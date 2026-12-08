import { useCallback, useEffect, useReducer, useRef } from 'react';
import {
  confirmBackendOrder,
  fetchBackendMenu,
  fetchKitchenOrders,
  subscribeSseEvents,
  updateKitchenOrderStatus,
  type ApiMenuItem,
  type ApiOrder,
} from '../../lib/servoxApi';
import {
  formatKotNumber,
  generateRandomOrderItems,
  TABLE_TILTS,
} from '../data/kdsData';
import type { KdsState, OrderItem, TableTicket } from '../types';

type KdsAction =
  | { type: 'SYNC_BACKEND_ORDERS'; orders: ApiOrder[]; activeOrderingTables: Set<number> }
  | { type: 'START_ORDERING'; tableNumber: number }
  | { type: 'APPEND_ITEM'; tableNumber: number; item: OrderItem }
  | { type: 'FINALIZE_ORDER'; tableNumber: number; orderedAt: number; orderId?: number }
  | { type: 'MARK_FINISHED'; tableNumber: number };

function createEmptyRailTables(): KdsState {
  const tables: TableTicket[] = Array.from({ length: 8 }, (_, idx) => {
    const tableNumber = idx + 1;
    return {
      tableNumber,
      tableLabel: String(tableNumber).padStart(2, '0'),
      kotNumber: formatKotNumber(400 + tableNumber),
      status: 'clear',
      tiltDeg: TABLE_TILTS[idx % TABLE_TILTS.length],
      items: [],
      orderedAt: null,
      orderIds: [],
    };
  });
  return { tables, nextKotSequence: 414 };
}

function mapOrdersToRailTables(
  existingTables: TableTicket[],
  orders: ApiOrder[],
  activeOrderingTables: Set<number>
): TableTicket[] {
  const activeOrders = orders.filter(
    (o) => o.status === 'CONFIRMED' || o.status === 'PREPARING'
  );

  const byTable = new Map<number, ApiOrder[]>();
  for (const order of activeOrders) {
    const list = byTable.get(order.table_number) ?? [];
    list.push(order);
    byTable.set(order.table_number, list);
  }

  const allTableNumbers = new Set<number>([1, 2, 3, 4, 5, 6, 7, 8]);
  for (const tableNumber of byTable.keys()) {
    allTableNumbers.add(tableNumber);
  }

  const sortedNumbers = [...allTableNumbers].sort((a, b) => a - b);

  return sortedNumbers.map((tableNumber) => {
    const existing = existingTables.find((t) => t.tableNumber === tableNumber);
    const tiltDeg =
      existing?.tiltDeg ?? TABLE_TILTS[(tableNumber - 1) % TABLE_TILTS.length];
    const tableLabel = String(tableNumber).padStart(2, '0');

    if (activeOrderingTables.has(tableNumber) && existing?.status === 'ordering') {
      return existing;
    }

    const tableOrders = byTable.get(tableNumber) ?? [];
    if (tableOrders.length === 0) {
      return {
        tableNumber,
        tableLabel,
        kotNumber: existing?.kotNumber ?? formatKotNumber(400 + tableNumber),
        status: 'clear',
        tiltDeg,
        items: [],
        orderedAt: null,
        orderIds: [],
      };
    }

    const sortedOrders = [...tableOrders].sort(
      (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
    );
    const oldestOrder = sortedOrders[0];
    const latestOrder = sortedOrders[sortedOrders.length - 1];

    const items: OrderItem[] = [];
    for (const order of sortedOrders) {
      order.items.forEach((line, idx) => {
        items.push({
          id: `order-${order.id}-${line.menu_item_id}-${idx}`,
          name: line.name,
          quantity: line.quantity,
          modifier: line.modifiers || undefined,
        });
      });
    }

    return {
      tableNumber,
      tableLabel,
      kotNumber: formatKotNumber(latestOrder.id),
      status: 'placed',
      tiltDeg,
      items,
      orderedAt: Date.parse(oldestOrder.created_at) || Date.now(),
      orderIds: sortedOrders.map((o) => o.id),
    };
  });
}

function kdsReducer(state: KdsState, action: KdsAction): KdsState {
  switch (action.type) {
    case 'SYNC_BACKEND_ORDERS':
      return {
        ...state,
        tables: mapOrdersToRailTables(
          state.tables,
          action.orders,
          action.activeOrderingTables
        ),
      };

    case 'START_ORDERING': {
      const kotNumber = formatKotNumber(state.nextKotSequence);
      return {
        nextKotSequence: state.nextKotSequence + 1,
        tables: state.tables.map((t) =>
          t.tableNumber === action.tableNumber
            ? { ...t, status: 'ordering', kotNumber, items: [], orderedAt: null, orderIds: [] }
            : t
        ),
      };
    }

    case 'APPEND_ITEM': {
      return {
        ...state,
        tables: state.tables.map((t) =>
          t.tableNumber === action.tableNumber && t.status === 'ordering'
            ? { ...t, items: [...t.items, action.item] }
            : t
        ),
      };
    }

    case 'FINALIZE_ORDER': {
      return {
        ...state,
        tables: state.tables.map((t) =>
          t.tableNumber === action.tableNumber && t.status === 'ordering'
            ? {
                ...t,
                status: 'placed',
                orderedAt: action.orderedAt,
                kotNumber: action.orderId ? formatKotNumber(action.orderId) : t.kotNumber,
                orderIds: action.orderId ? [action.orderId] : t.orderIds,
              }
            : t
        ),
      };
    }

    case 'MARK_FINISHED': {
      return {
        ...state,
        tables: state.tables.map((t) =>
          t.tableNumber === action.tableNumber
            ? { ...t, status: 'clear', items: [], orderedAt: null, orderIds: [] }
            : t
        ),
      };
    }

    default:
      return state;
  }
}

function randomStreamDelayMs(): number {
  return 700 + Math.floor(Math.random() * 400);
}

export function useKitchenQueue() {
  const [state, dispatch] = useReducer(kdsReducer, null, createEmptyRailTables);

  const timersByTableRef = useRef<Map<number, number[]>>(new Map());
  const tablesRef = useRef(state.tables);
  tablesRef.current = state.tables;
  const backendMenuRef = useRef<ApiMenuItem[]>([]);

  const syncFromBackend = useCallback(async () => {
    try {
      const res = await fetchKitchenOrders();
      if (!Array.isArray(res.orders)) return;
      const activeOrderingTables = new Set<number>(timersByTableRef.current.keys());
      dispatch({
        type: 'SYNC_BACKEND_ORDERS',
        orders: res.orders,
        activeOrderingTables,
      });
    } catch {
      // Offline / fail-open: retain current visible queue
    }
  }, []);

  const clearTableTimers = useCallback((tableNumber: number) => {
    const existing = timersByTableRef.current.get(tableNumber);
    if (existing) {
      existing.forEach((id) => window.clearTimeout(id));
      timersByTableRef.current.delete(tableNumber);
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    timersByTableRef.current.forEach((ids) => {
      ids.forEach((id) => window.clearTimeout(id));
    });
    timersByTableRef.current.clear();
  }, []);

  useEffect(() => {
    void syncFromBackend();
    fetchBackendMenu()
      .then((res) => {
        if (Array.isArray(res.menu)) {
          backendMenuRef.current = res.menu;
        }
      })
      .catch(() => undefined);

    const unsubscribe = subscribeSseEvents('/api/v1/kitchen/stream', {
      order_confirmed: () => void syncFromBackend(),
      order_status_updated: () => void syncFromBackend(),
      table_settled: () => void syncFromBackend(),
    });

    const pollId = window.setInterval(() => void syncFromBackend(), 15_000);

    return () => {
      unsubscribe();
      window.clearInterval(pollId);
      clearAllTimers();
    };
  }, [clearAllTimers, syncFromBackend]);

  const scheduleItemStream = useCallback(
    (
      tableNumber: number,
      itemsToStream: Array<OrderItem & { menuItemId?: number }>
    ) => {
      clearTableTimers(tableNumber);
      const timerIds: number[] = [];
      let cumulativeMs = 0;

      itemsToStream.forEach((item) => {
        cumulativeMs += randomStreamDelayMs();
        const itemTimer = window.setTimeout(() => {
          dispatch({ type: 'APPEND_ITEM', tableNumber, item });
        }, cumulativeMs);
        timerIds.push(itemTimer);
      });

      const finalizeTimer = window.setTimeout(async () => {
        timersByTableRef.current.delete(tableNumber);
        const dbItems = itemsToStream.filter(
          (i): i is OrderItem & { menuItemId: number } =>
            typeof i.menuItemId === 'number' && i.menuItemId > 0
        );

        if (dbItems.length > 0) {
          try {
            const confirmed = await confirmBackendOrder({
              table_number: tableNumber,
              items: dbItems.map((i) => ({
                menu_item_id: i.menuItemId,
                quantity: i.quantity,
                modifiers: i.modifier || '',
              })),
              notes: 'Confirmed from Kitchen Voice Simulator',
            });
            dispatch({
              type: 'FINALIZE_ORDER',
              tableNumber,
              orderedAt: Date.now(),
              orderId: confirmed.order_id,
            });
            void syncFromBackend();
            return;
          } catch {
            // Fall through to local finalization if offline
          }
        }

        dispatch({ type: 'FINALIZE_ORDER', tableNumber, orderedAt: Date.now() });
      }, cumulativeMs + 900);
      timerIds.push(finalizeTimer);

      timersByTableRef.current.set(tableNumber, timerIds);
    },
    [clearTableTimers, syncFromBackend]
  );

  const startNewVoiceOrder = useCallback(() => {
    const clearTables = tablesRef.current.filter((t) => t.status === 'clear');
    if (clearTables.length === 0) return false;

    const chosen = clearTables[Math.floor(Math.random() * clearTables.length)];
    const dishCount = Math.random() > 0.45 ? 4 : 3;

    const availableDbMenu = backendMenuRef.current.filter(
      (m) => m.is_available && m.stock_qty >= 2
    );

    const itemsToStream: Array<OrderItem & { menuItemId?: number }> =
      availableDbMenu.length >= dishCount
        ? [...availableDbMenu]
            .sort(() => Math.random() - 0.5)
            .slice(0, dishCount)
            .map((m, idx) => ({
              id: `kds-sim-${Date.now()}-${idx}`,
              menuItemId: m.id,
              name: m.name,
              quantity: Math.floor(Math.random() * 2) + 1,
              modifier: idx === 0 && !/tea|coffee|lassi|milk/i.test(m.name) ? 'Less Spicy' : undefined,
            }))
        : generateRandomOrderItems(dishCount);

    tablesRef.current = tablesRef.current.map((t) =>
      t.tableNumber === chosen.tableNumber ? { ...t, status: 'ordering' } : t
    );

    dispatch({ type: 'START_ORDERING', tableNumber: chosen.tableNumber });
    scheduleItemStream(chosen.tableNumber, itemsToStream);
    return true;
  }, [scheduleItemStream]);

  const markFinished = useCallback(
    async (tableNumber: number) => {
      clearTableTimers(tableNumber);
      const current = tablesRef.current.find((t) => t.tableNumber === tableNumber);
      const orderIds = current?.orderIds ?? [];

      tablesRef.current = tablesRef.current.map((t) =>
        t.tableNumber === tableNumber ? { ...t, status: 'clear' } : t
      );
      dispatch({ type: 'MARK_FINISHED', tableNumber });

      if (orderIds.length > 0) {
        try {
          await Promise.all(
            orderIds.map((id) => updateKitchenOrderStatus(id, 'READY'))
          );
          await syncFromBackend();
        } catch {
          // If backend fails, re-sync on next tick
          void syncFromBackend();
        }
      }
    },
    [clearTableTimers, syncFromBackend]
  );

  const orderingCount = state.tables.filter((t) => t.status === 'ordering').length;
  const placedCount = state.tables.filter((t) => t.status === 'placed').length;
  const clearCount = state.tables.filter((t) => t.status === 'clear').length;

  return {
    tables: state.tables,
    orderingCount,
    placedCount,
    totalTables: state.tables.length,
    allTablesBusy: clearCount === 0,
    startNewVoiceOrder,
    markFinished,
  };
}
