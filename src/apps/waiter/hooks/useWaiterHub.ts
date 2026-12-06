import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  confirmBackendOrder,
  createBackendWaiterTask,
  fetchBackendMenu,
  fetchOrdersList,
  fetchWaiterTables,
  FLOOR_TABLE_LAYOUT,
  formatTableLabel,
  parseModifiersList,
  settleBackendTable,
  subscribeSseEvents,
  updateKitchenOrderStatus,
  updateOrderStatusDirect,
  updateWaiterTaskStatus,
  type ApiMenuItem,
  type ApiOrder,
  type ApiWaiterTable,
} from '../../lib/servoxApi';
import { createSeedTables, generateVoiceOrderLines } from '../data/seedTables';
import { formatINR } from '../lib/format';
import type { OrderLine, TableData, ToastItem, WaiterState } from '../types';

type WaiterAction =
  | { type: 'SYNC_BACKEND'; tables: TableData[] }
  | {
      type: 'SET_STATE';
      tableId: number;
      state: WaiterState;
      billAmount?: number | null;
      restoreItems?: OrderLine[];
      covers?: number;
      seatedAt?: number;
    }
  | { type: 'ADD_ITEM'; tableId: number; item: OrderLine }
  | { type: 'MARK_COLLECTED'; tableId: number }
  | { type: 'MARK_PAID'; tableId: number; paidAt: number }
  | { type: 'SETTLE_ORDERING'; tableId: number }
  | { type: 'RESET_ALL'; tables: TableData[] };

function createEmptyFloorTables(): TableData[] {
  return FLOOR_TABLE_LAYOUT.map((meta) => ({
    id: meta.id,
    label: meta.label,
    zone: meta.zone,
    state: 'normal',
    seats: meta.seats,
    covers: 0,
    items: [],
    seatedAt: null,
    lastServedAt: null,
    billAmount: null,
    vacant: true,
    serveTaskIds: [],
    billTaskIds: [],
    readyOrderIds: [],
  }));
}

function mapBackendToWaiterTables(
  apiTables: ApiWaiterTable[],
  orders: ApiOrder[],
  existingTables: TableData[],
  activeVoiceTables: Set<number>
): TableData[] {
  const waiterMap = new Map<number, ApiWaiterTable>();
  for (const wt of apiTables) {
    waiterMap.set(wt.table_number, wt);
  }

  const openOrdersByTable = new Map<number, ApiOrder[]>();
  const latestSettledByTable = new Map<number, ApiOrder>();

  for (const order of orders) {
    if (order.status === 'SETTLED') {
      const prev = latestSettledByTable.get(order.table_number);
      if (!prev || Date.parse(order.updated_at) > Date.parse(prev.updated_at)) {
        latestSettledByTable.set(order.table_number, order);
      }
      continue;
    }
    if (order.status === 'CANCELLED') continue;
    const list = openOrdersByTable.get(order.table_number) ?? [];
    list.push(order);
    openOrdersByTable.set(order.table_number, list);
  }

  return FLOOR_TABLE_LAYOUT.map((meta) => {
    const existing = existingTables.find((t) => t.id === meta.id);
    if (activeVoiceTables.has(meta.id) && existing?.state === 'ordering') {
      return existing;
    }

    const apiRow = waiterMap.get(meta.id);
    const tableOrders = openOrdersByTable.get(meta.id) ?? [];
    const openTasks = Array.isArray(apiRow?.open_tasks) ? apiRow.open_tasks : [];

    const serveTasks = openTasks.filter((t) => t.task_type === 'SERVE_ORDER');
    const billTasks = openTasks.filter((t) => t.task_type === 'BILL_REQUEST');
    const readyOrders = tableOrders.filter((o) => o.status === 'READY');

    const sortedOrders = [...tableOrders].sort(
      (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
    );

    const items: OrderLine[] = [];
    let openSubtotal = 0;
    for (const order of sortedOrders) {
      openSubtotal += Number(order.total_inr || 0);
      order.items.forEach((line, idx) => {
        items.push({
          id: `w-ord-${order.id}-${line.menu_item_id}-${idx}`,
          qty: line.quantity,
          name: line.name,
          modifiers: parseModifiersList(line.modifiers),
        });
      });
    }

    const billWithGst =
      openSubtotal > 0 ? Math.round(openSubtotal * 1.05) : null;

    let derivedState: WaiterState = 'normal';
    if (billTasks.length > 0) {
      derivedState = 'bill';
    } else if (serveTasks.length > 0 || readyOrders.length > 0) {
      derivedState = 'collect';
    } else if (apiRow?.active_call_room && apiRow.table_status === 'SEATED') {
      derivedState = 'ordering';
    }

    const isOccupied =
      derivedState !== 'normal' ||
      tableOrders.length > 0 ||
      openTasks.length > 0 ||
      (apiRow !== undefined && apiRow.table_status !== 'VACANT');

    const seatedAt = apiRow?.occupied_since
      ? Date.parse(apiRow.occupied_since)
      : sortedOrders[0]
        ? Date.parse(sortedOrders[0].created_at)
        : null;

    const settledOrder = latestSettledByTable.get(meta.id);
    const lastServedAt = !isOccupied && settledOrder
      ? Date.parse(settledOrder.updated_at)
      : null;

    return {
      id: meta.id,
      label: meta.label,
      zone: meta.zone,
      state: derivedState,
      seats: meta.seats,
      covers: isOccupied ? Math.min(meta.seats, Math.max(2, Math.ceil(meta.seats * 0.75))) : 0,
      items,
      seatedAt,
      lastServedAt,
      billAmount: derivedState === 'bill' ? billWithGst : null,
      vacant: !isOccupied,
      serveTaskIds: serveTasks.map((t) => t.id),
      billTaskIds: billTasks.map((t) => t.id),
      readyOrderIds: readyOrders.map((o) => o.id),
    };
  });
}

function waiterReducer(tables: TableData[], action: WaiterAction): TableData[] {
  switch (action.type) {
    case 'SYNC_BACKEND':
      return action.tables;
    case 'SET_STATE':
      return tables.map((t) =>
        t.id !== action.tableId
          ? t
          : {
              ...t,
              state: action.state,
              vacant: false,
              covers: action.covers ?? (t.covers > 0 ? t.covers : Math.min(t.seats, 2)),
              seatedAt: action.seatedAt ?? t.seatedAt ?? Date.now(),
              billAmount: action.billAmount !== undefined ? action.billAmount : t.billAmount,
              items: action.restoreItems ?? t.items,
            }
      );
    case 'ADD_ITEM':
      return tables.map((t) => (t.id !== action.tableId ? t : { ...t, items: [...t.items, action.item] }));
    case 'MARK_COLLECTED':
      return tables.map((t) =>
        t.id !== action.tableId
          ? t
          : { ...t, state: 'normal', serveTaskIds: [], readyOrderIds: [] }
      );
    case 'MARK_PAID':
      return tables.map((t) =>
        t.id !== action.tableId
          ? t
          : {
              ...t,
              state: 'normal',
              items: [],
              billAmount: null,
              vacant: true,
              covers: 0,
              seatedAt: null,
              lastServedAt: action.paidAt,
              serveTaskIds: [],
              billTaskIds: [],
              readyOrderIds: [],
            }
      );
    case 'SETTLE_ORDERING':
      return tables.map((t) =>
        t.id !== action.tableId || t.state !== 'ordering' ? t : { ...t, state: 'normal' }
      );
    case 'RESET_ALL':
      return action.tables;
    default:
      return tables;
  }
}

const BASE_TITLE = 'Servox • Waiter Hub';

export function useWaiterHub() {
  const [tables, dispatch] = useReducer(waiterReducer, null, createEmptyFloorTables);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [highlightedTableId, setHighlightedTableId] = useState<number | null>(null);

  const tablesRef = useRef(tables);
  tablesRef.current = tables;
  const backendMenuRef = useRef<ApiMenuItem[]>([]);

  const voiceTimersRef = useRef<Map<number, number[]>>(new Map());
  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const highlightTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((tableId: number, message: string) => {
    toastSeqRef.current += 1;
    const id = `toast-${toastSeqRef.current}`;
    setToasts((prev) => [...prev.slice(-3), { id, tableId, message }]);
    const timer = window.setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
    toastTimersRef.current.set(id, timer);
  }, []);

  const syncFromBackend = useCallback(async () => {
    try {
      const [waiterRes, ordersRes] = await Promise.all([
        fetchWaiterTables(),
        fetchOrdersList(200),
      ]);
      const mapped = mapBackendToWaiterTables(
        waiterRes.tables ?? [],
        ordersRes.orders ?? [],
        tablesRef.current,
        new Set(voiceTimersRef.current.keys())
      );
      dispatch({ type: 'SYNC_BACKEND', tables: mapped });
    } catch {
      // Offline / fail-open: retain visible floor state
    }
  }, []);

  const clearTableVoiceTimers = useCallback((tableId: number) => {
    const existing = voiceTimersRef.current.get(tableId);
    if (existing) {
      existing.forEach((id) => window.clearTimeout(id));
      voiceTimersRef.current.delete(tableId);
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    voiceTimersRef.current.forEach((ids) => ids.forEach((id) => window.clearTimeout(id)));
    voiceTimersRef.current.clear();
    toastTimersRef.current.forEach((id) => window.clearTimeout(id));
    toastTimersRef.current.clear();
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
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

    const unsubWaiter = subscribeSseEvents('/api/v1/waiter/stream', {
      waiter_task_created: (payload) => {
        if (payload && typeof payload === 'object') {
          const p = payload as { table_number?: number; task_type?: string };
          if (typeof p.table_number === 'number') {
            const label = formatTableLabel(p.table_number);
            if (p.task_type === 'SERVE_ORDER') {
              pushToast(p.table_number, `${label} • Order ready at pass`);
            } else if (p.task_type === 'BILL_REQUEST') {
              pushToast(p.table_number, `${label} • Bill requested`);
            } else {
              pushToast(p.table_number, `${label} • Waiter requested`);
            }
          }
        }
        void syncFromBackend();
      },
      waiter_task_updated: () => void syncFromBackend(),
    });

    const unsubKitchen = subscribeSseEvents('/api/v1/kitchen/stream', {
      order_confirmed: () => void syncFromBackend(),
      order_status_updated: () => void syncFromBackend(),
      table_settled: () => void syncFromBackend(),
    });

    const pollId = window.setInterval(() => {
      setNowMs(Date.now());
      void syncFromBackend();
    }, 15_000);

    return () => {
      unsubWaiter();
      unsubKitchen();
      window.clearInterval(pollId);
      clearAllTimers();
    };
  }, [clearAllTimers, pushToast, syncFromBackend]);

  const highlightTable = useCallback((tableId: number) => {
    if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    setHighlightedTableId(tableId);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedTableId(null);
      highlightTimerRef.current = null;
    }, 1700);
  }, []);

  const alertCount = tables.filter((t) => t.state === 'collect' || t.state === 'bill').length;

  useEffect(() => {
    document.title = alertCount > 0 ? `(${alertCount}) ${BASE_TITLE}` : BASE_TITLE;
  }, [alertCount]);

  const markCollected = useCallback(
    async (tableId: number) => {
      const current = tablesRef.current.find((t) => t.id === tableId);
      dispatch({ type: 'MARK_COLLECTED', tableId });

      const taskIds = current?.serveTaskIds ?? [];
      const readyOrderIds = current?.readyOrderIds ?? [];

      try {
        if (taskIds.length > 0) {
          await Promise.all(taskIds.map((id) => updateWaiterTaskStatus(id, 'COMPLETED')));
        } else if (readyOrderIds.length > 0) {
          await Promise.all(readyOrderIds.map((id) => updateOrderStatusDirect(id, 'SERVED')));
        }
        await syncFromBackend();
      } catch {
        void syncFromBackend();
      }
    },
    [syncFromBackend]
  );

  const markPaid = useCallback(
    async (tableId: number) => {
      const paidAt = Date.now();
      setNowMs(paidAt);
      dispatch({ type: 'MARK_PAID', tableId, paidAt });
      try {
        await settleBackendTable(tableId);
        await syncFromBackend();
      } catch {
        void syncFromBackend();
      }
    },
    [syncFromBackend]
  );

  const triggerMockKitchenDone = useCallback(async () => {
    clearTableVoiceTimers(4);
    try {
      const ordersRes = await fetchOrdersList(100);
      const table4Open = (ordersRes.orders ?? []).filter(
        (o) =>
          o.table_number === 4 &&
          (o.status === 'CONFIRMED' || o.status === 'PREPARING')
      );
      if (table4Open.length > 0) {
        await Promise.all(
          table4Open.map((o) => updateKitchenOrderStatus(o.id, 'READY'))
        );
        await syncFromBackend();
        return;
      }

      const menuRes = backendMenuRef.current.length > 0
        ? { menu: backendMenuRef.current }
        : await fetchBackendMenu();
      const picks = (menuRes.menu ?? [])
        .filter((m) => m.is_available && m.stock_qty >= 2)
        .slice(0, 2);

      if (picks.length > 0) {
        const confirmed = await confirmBackendOrder({
          table_number: 4,
          items: picks.map((m) => ({ menu_item_id: m.id, quantity: 1, modifiers: '' })),
          notes: 'Kitchen Ready Demo Trigger',
        });
        await updateKitchenOrderStatus(confirmed.order_id, 'READY');
        await syncFromBackend();
        return;
      }
    } catch {
      // Fall back to local simulation if offline
    }

    const currentT4 = tablesRef.current.find((t) => t.id === 4);
    const seededT4 = createSeedTables(Date.now()).find((t) => t.id === 4)!;
    const restoreItems = currentT4 && currentT4.items.length > 0 ? currentT4.items : seededT4.items;
    dispatch({
      type: 'SET_STATE',
      tableId: 4,
      state: 'collect',
      restoreItems,
      covers: currentT4 && currentT4.covers > 0 ? currentT4.covers : 4,
      seatedAt: currentT4?.seatedAt ?? seededT4.seatedAt ?? Date.now(),
    });
    pushToast(4, 'Table 04 • Order ready at pass');
  }, [clearTableVoiceTimers, pushToast, syncFromBackend]);

  const triggerMockCashierBill = useCallback(async () => {
    clearTableVoiceTimers(8);
    try {
      const ordersRes = await fetchOrdersList(100);
      const table8Open = (ordersRes.orders ?? []).filter(
        (o) =>
          o.table_number === 8 &&
          !['SETTLED', 'CANCELLED'].includes(o.status)
      );
      if (table8Open.length === 0) {
        const menuRes = backendMenuRef.current.length > 0
          ? { menu: backendMenuRef.current }
          : await fetchBackendMenu();
        const picks = (menuRes.menu ?? [])
          .filter((m) => m.is_available && m.stock_qty >= 2)
          .slice(0, 3);
        if (picks.length > 0) {
          await confirmBackendOrder({
            table_number: 8,
            items: picks.map((m) => ({ menu_item_id: m.id, quantity: 1, modifiers: '' })),
            notes: 'Cashier Bill Demo Trigger',
          });
        }
      }
      await createBackendWaiterTask({
        table_number: 8,
        task_type: 'BILL_REQUEST',
        priority: 'HIGH',
        notes: 'Cashier generated final bill for Table 08',
      });
      await syncFromBackend();
      return;
    } catch {
      // Fall back to local simulation if offline
    }

    const currentT8 = tablesRef.current.find((t) => t.id === 8);
    const seededT8 = createSeedTables(Date.now()).find((t) => t.id === 8)!;
    const restoreItems = currentT8 && currentT8.items.length > 0 ? currentT8.items : seededT8.items;
    dispatch({
      type: 'SET_STATE',
      tableId: 8,
      state: 'bill',
      billAmount: 1440,
      restoreItems,
      covers: currentT8 && currentT8.covers > 0 ? currentT8.covers : 4,
      seatedAt: currentT8?.seatedAt ?? seededT8.seatedAt ?? Date.now(),
    });
    pushToast(8, `Table 08 • Bill generated (${formatINR(1440)})`);
  }, [clearTableVoiceTimers, pushToast, syncFromBackend]);

  const triggerMockVoiceOrder = useCallback(() => {
    const vacantNormal = tablesRef.current.filter((t) => t.state === 'normal' && t.vacant);
    const fallbackNormal = tablesRef.current.filter((t) => t.state === 'normal');
    const candidates = vacantNormal.length > 0 ? vacantNormal : fallbackNormal;
    if (candidates.length === 0) return;

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    clearTableVoiceTimers(chosen.id);
    const dishCount = Math.random() > 0.45 ? 3 : 2;
    const availableDbMenu = backendMenuRef.current.filter(
      (m) => m.is_available && m.stock_qty >= 2
    );

    const streamDbPicks =
      availableDbMenu.length >= dishCount
        ? [...availableDbMenu].sort(() => Math.random() - 0.5).slice(0, dishCount)
        : [];

    const streamItems: OrderLine[] =
      streamDbPicks.length > 0
        ? streamDbPicks.map((m, idx) => ({
            id: `w-sim-${Date.now()}-${idx}`,
            qty: 1,
            name: m.name,
            modifiers: idx === 0 && !/tea|coffee|lassi|milk/i.test(m.name) ? ['Less Spicy'] : [],
          }))
        : generateVoiceOrderLines(dishCount, chosen.items.map((i) => i.name));

    dispatch({
      type: 'SET_STATE',
      tableId: chosen.id,
      state: 'ordering',
      covers: chosen.covers > 0 ? chosen.covers : Math.min(chosen.seats, 2),
      seatedAt: chosen.seatedAt ?? Date.now(),
    });

    const timerIds: number[] = [];
    const stepDelay = Math.floor(2400 / streamItems.length);
    streamItems.forEach((item, idx) => {
      timerIds.push(
        window.setTimeout(
          () => dispatch({ type: 'ADD_ITEM', tableId: chosen.id, item }),
          (idx + 1) * stepDelay
        )
      );
    });
    timerIds.push(
      window.setTimeout(async () => {
        voiceTimersRef.current.delete(chosen.id);
        if (streamDbPicks.length > 0) {
          try {
            await confirmBackendOrder({
              table_number: chosen.id,
              items: streamDbPicks.map((m, idx) => ({
                menu_item_id: m.id,
                quantity: 1,
                modifiers: streamItems[idx]?.modifiers?.[0] || '',
              })),
              notes: 'Ordered via Waiter Voice Simulator',
            });
            await syncFromBackend();
            return;
          } catch {
            // Fail open to local settlement
          }
        }
        dispatch({ type: 'SETTLE_ORDERING', tableId: chosen.id });
      }, 3000)
    );
    voiceTimersRef.current.set(chosen.id, timerIds);
    pushToast(chosen.id, `${chosen.label} • Voice order started`);
  }, [clearTableVoiceTimers, pushToast, syncFromBackend]);

  const resetAll = useCallback(async () => {
    clearAllTimers();
    const now = Date.now();
    setNowMs(now);
    setToasts([]);
    setHighlightedTableId(null);

    try {
      const activeTables = tablesRef.current.filter((t) => !t.vacant || t.items.length > 0);
      await Promise.all(activeTables.map((t) => settleBackendTable(t.id)));
      await syncFromBackend();
    } catch {
      dispatch({ type: 'RESET_ALL', tables: createSeedTables(now) });
    }
  }, [clearAllTimers, syncFromBackend]);

  return {
    tables,
    nowMs,
    alertCount,
    toasts,
    highlightedTableId,
    markCollected,
    markPaid,
    triggerMockKitchenDone,
    triggerMockCashierBill,
    triggerMockVoiceOrder,
    resetAll,
    dismissToast,
    highlightTable,
  };
}
