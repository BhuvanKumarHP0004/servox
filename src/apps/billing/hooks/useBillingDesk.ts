import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  confirmBackendOrder,
  createBackendWaiterTask,
  fetchAdminOverview,
  fetchBackendMenu,
  fetchOrdersList,
  fetchWaiterTables,
  FLOOR_TABLE_LAYOUT,
  formatTableLabel,
  parseModifiersList,
  settleBackendTable,
  subscribeSseEvents,
  type ApiMenuItem,
  type ApiOrder,
  type ApiWaiterTable,
} from '../../lib/servoxApi';
import { createSeedTables } from '../data/seedLedger';
import {
  calculateBillBreakdown,
  deriveDocumentTitle,
  deriveLedgerCounts,
} from '../lib/billing';
import {
  generateMockItems,
  PAYMENT_MODE_REQUESTS,
  pickRandomMenuItem,
} from '../lib/menu';
import { useReducedMotionPreference } from './useReducedMotion';
import type { LineItem, PaymentMode, TableBill, ToastItem } from '../types';

export interface BillingDeskState {
  tables: TableBill[];
  selectedTableId: number | null;
  todaySettled: number;
  nextBillNumber: number;
}

export type BillingAction =
  | { type: 'SYNC_BACKEND'; tables: TableBill[]; todaySettled?: number }
  | { type: 'SELECT_TABLE'; tableId: number | null }
  | {
      type: 'START_RUNNING';
      tableId: number;
      covers: number;
      items: LineItem[];
      billNumber: number;
      seatedAt: number;
    }
  | { type: 'ADD_ITEM'; tableId: number; item: LineItem }
  | {
      type: 'FINALIZE_BILL';
      tableId: number;
      paymentMode: PaymentMode;
      billNumber: number;
      seedItems?: LineItem[];
      covers?: number;
      seatedAt?: number;
    }
  | { type: 'SET_DISCOUNT'; tableId: number; discountPct: 0 | 5 | 10 }
  | { type: 'SET_SPLIT'; tableId: number; splitWays: 1 | 2 | 3 | 4 }
  | { type: 'MARK_PRINTED'; tableId: number }
  | { type: 'MARK_PAID'; tableId: number; paidAt: number }
  | { type: 'CLEAR_SETTLED'; tableId: number }
  | { type: 'RESET_FLOOR'; tables: TableBill[]; todaySettled: number };

interface LocalTableMeta {
  discountPct: 0 | 5 | 10;
  splitWays: 1 | 2 | 3 | 4;
  printed: boolean;
  paymentMode: PaymentMode | null;
}

function createEmptyLedgerState(): BillingDeskState {
  const tables: TableBill[] = FLOOR_TABLE_LAYOUT.map((meta) => ({
    id: meta.id,
    label: meta.label,
    seats: meta.seats,
    state: 'vacant',
    covers: 0,
    items: [],
    paymentMode: null,
    billNumber: null,
    discountPct: 0,
    splitWays: 1,
    printed: false,
    seatedAt: null,
    lastBill: null,
  }));

  return {
    tables,
    selectedTableId: null,
    todaySettled: 0,
    nextBillNumber: 2043,
  };
}

function mapBackendToBillingTables(
  apiTables: ApiWaiterTable[],
  orders: ApiOrder[],
  existingTables: TableBill[],
  recentlySettledIds: Set<number>
): TableBill[] {
  const waiterMap = new Map<number, ApiWaiterTable>();
  for (const t of apiTables) {
    waiterMap.set(t.table_number, t);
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
    const prev = existingTables.find((t) => t.id === meta.id);
    const apiRow = waiterMap.get(meta.id);
    const openOrders = [...(openOrdersByTable.get(meta.id) ?? [])].sort(
      (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
    );
    const openTasks = Array.isArray(apiRow?.open_tasks) ? apiRow.open_tasks : [];
    const hasBillRequest = openTasks.some((t) => t.task_type === 'BILL_REQUEST');

    if (openOrders.length > 0) {
      const items: LineItem[] = [];
      for (const order of openOrders) {
        order.items.forEach((line, idx) => {
          items.push({
            id: `bill-ord-${order.id}-${line.menu_item_id}-${idx}`,
            name: line.name,
            qty: line.quantity,
            unitPrice: Number(line.unit_price_inr || 0),
            modifiers: parseModifiersList(line.modifiers),
          });
        });
      }

      const latestOrder = openOrders[openOrders.length - 1];
      const oldestOrder = openOrders[0];
      const isFinal = hasBillRequest;

      return {
        id: meta.id,
        label: meta.label,
        seats: meta.seats,
        state: isFinal ? 'final' : 'running',
        covers: Math.min(meta.seats, Math.max(2, Math.ceil(meta.seats * 0.75))),
        items,
        paymentMode: isFinal ? (prev?.paymentMode ?? 'UPI') : prev?.paymentMode ?? null,
        billNumber: 2000 + latestOrder.id,
        discountPct: prev?.discountPct ?? 0,
        splitWays: prev?.splitWays ?? 1,
        printed: prev?.printed ?? false,
        seatedAt:
          (apiRow?.occupied_since ? Date.parse(apiRow.occupied_since) : null) ??
          Date.parse(oldestOrder.created_at),
        lastBill: null,
      };
    }

    const settledOrder = latestSettledByTable.get(meta.id);
    const lastBill = settledOrder
      ? {
          amount: Math.round(Number(settledOrder.total_inr || 0) * 1.05),
          paidVia: (prev?.lastBill?.paidVia ?? 'UPI') as PaymentMode,
          paidAt: Date.parse(settledOrder.updated_at),
        }
      : prev?.lastBill ?? null;

    return {
      id: meta.id,
      label: meta.label,
      seats: meta.seats,
      state: recentlySettledIds.has(meta.id) ? 'settled' : 'vacant',
      covers: 0,
      items: [],
      paymentMode: null,
      billNumber: null,
      discountPct: 0,
      splitWays: 1,
      printed: false,
      seatedAt: null,
      lastBill,
    };
  });
}

function billingReducer(
  state: BillingDeskState,
  action: BillingAction
): BillingDeskState {
  switch (action.type) {
    case 'SYNC_BACKEND': {
      const selectedStillActive =
        state.selectedTableId !== null &&
        action.tables.some((t) => t.id === state.selectedTableId);
      const firstBillable =
        action.tables.find((t) => t.state === 'final' || t.state === 'running')?.id ??
        null;

      return {
        ...state,
        tables: action.tables,
        selectedTableId: selectedStillActive
          ? state.selectedTableId
          : firstBillable,
        todaySettled:
          typeof action.todaySettled === 'number'
            ? action.todaySettled
            : state.todaySettled,
      };
    }

    case 'SELECT_TABLE':
      return {
        ...state,
        selectedTableId: action.tableId,
      };

    case 'START_RUNNING':
      return {
        ...state,
        nextBillNumber: Math.max(state.nextBillNumber, action.billNumber + 1),
        tables: state.tables.map((table) => {
          if (table.id !== action.tableId) return table;
          return {
            ...table,
            state: 'running',
            covers: action.covers,
            items: action.items,
            paymentMode: null,
            billNumber: action.billNumber,
            discountPct: 0,
            splitWays: 1,
            printed: false,
            seatedAt: action.seatedAt,
          };
        }),
      };

    case 'ADD_ITEM':
      return {
        ...state,
        tables: state.tables.map((table) => {
          if (table.id !== action.tableId || table.state !== 'running') {
            return table;
          }
          return {
            ...table,
            items: [...table.items, action.item],
            printed: false,
          };
        }),
      };

    case 'FINALIZE_BILL':
      return {
        ...state,
        nextBillNumber: Math.max(state.nextBillNumber, action.billNumber + 1),
        tables: state.tables.map((table) => {
          if (table.id !== action.tableId) return table;
          const nextItems = action.seedItems ?? table.items;
          return {
            ...table,
            state: 'final',
            covers: action.covers ?? (table.covers > 0 ? table.covers : 2),
            items: nextItems,
            paymentMode: action.paymentMode,
            billNumber: table.billNumber ?? action.billNumber,
            seatedAt: table.seatedAt ?? action.seatedAt ?? Date.now(),
            printed: false,
          };
        }),
      };

    case 'SET_DISCOUNT':
      return {
        ...state,
        tables: state.tables.map((table) => {
          if (table.id !== action.tableId) return table;
          if (table.state !== 'running' && table.state !== 'final') {
            return table;
          }
          return {
            ...table,
            discountPct: action.discountPct,
          };
        }),
      };

    case 'SET_SPLIT':
      return {
        ...state,
        tables: state.tables.map((table) => {
          if (table.id !== action.tableId) return table;
          if (table.state !== 'running' && table.state !== 'final') {
            return table;
          }
          return {
            ...table,
            splitWays: action.splitWays,
          };
        }),
      };

    case 'MARK_PRINTED':
      return {
        ...state,
        tables: state.tables.map((table) => {
          if (table.id !== action.tableId) return table;
          return {
            ...table,
            printed: true,
          };
        }),
      };

    case 'MARK_PAID': {
      const target = state.tables.find((t) => t.id === action.tableId);
      if (!target || (target.state !== 'running' && target.state !== 'final')) {
        return state;
      }

      const breakdown = calculateBillBreakdown(target.items, target.discountPct);
      const paidAmount = breakdown.grandTotalRupees;
      const paidVia: PaymentMode = target.paymentMode ?? 'UPI';

      return {
        ...state,
        todaySettled: state.todaySettled + paidAmount,
        selectedTableId:
          state.selectedTableId === action.tableId ? null : state.selectedTableId,
        tables: state.tables.map((table) => {
          if (table.id !== action.tableId) return table;
          return {
            ...table,
            state: 'settled',
            covers: 0,
            items: [],
            paymentMode: null,
            billNumber: null,
            discountPct: 0,
            splitWays: 1,
            printed: false,
            seatedAt: null,
            lastBill: {
              amount: paidAmount,
              paidVia,
              paidAt: action.paidAt,
            },
          };
        }),
      };
    }

    case 'CLEAR_SETTLED':
      return {
        ...state,
        tables: state.tables.map((table) => {
          if (table.id !== action.tableId || table.state !== 'settled') {
            return table;
          }
          return {
            ...table,
            state: 'vacant',
          };
        }),
      };

    case 'RESET_FLOOR':
      return {
        ...state,
        tables: action.tables,
        todaySettled: action.todaySettled,
        selectedTableId: null,
      };

    default:
      return state;
  }
}

export interface PrintJob {
  tableId: number;
  jobKey: number;
}

export function useBillingDesk() {
  const reducedMotion = useReducedMotionPreference();
  const [state, dispatch] = useReducer(
    billingReducer,
    null,
    createEmptyLedgerState
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [noVacantHint, setNoVacantHint] = useState(false);
  const [printJob, setPrintJob] = useState<PrintJob | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const backendMenuRef = useRef<ApiMenuItem[]>([]);
  const localMetaRef = useRef<Map<number, LocalTableMeta>>(new Map());

  const runningTimersRef = useRef<Map<number, number>>(new Map());
  const settledTimersRef = useRef<Map<number, number>>(new Map());
  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const printTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef(0);
  const printSeqRef = useRef(0);

  const clearRunningTimer = useCallback((tableId: number) => {
    const id = runningTimersRef.current.get(tableId);
    if (id !== undefined) {
      window.clearTimeout(id);
      runningTimersRef.current.delete(tableId);
    }
  }, []);

  const clearSettledTimer = useCallback((tableId: number) => {
    const id = settledTimersRef.current.get(tableId);
    if (id !== undefined) {
      window.clearTimeout(id);
      settledTimersRef.current.delete(tableId);
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    runningTimersRef.current.forEach((id) => window.clearTimeout(id));
    runningTimersRef.current.clear();

    settledTimersRef.current.forEach((id) => window.clearTimeout(id));
    settledTimersRef.current.clear();

    toastTimersRef.current.forEach((id) => window.clearTimeout(id));
    toastTimersRef.current.clear();

    if (printTimerRef.current !== null) {
      window.clearTimeout(printTimerRef.current);
      printTimerRef.current = null;
    }

    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
  }, []);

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
      const [waiterRes, ordersRes, overviewRes] = await Promise.all([
        fetchWaiterTables(),
        fetchOrdersList(200),
        fetchAdminOverview(),
      ]);

      const merged = mapBackendToBillingTables(
        waiterRes.tables ?? [],
        ordersRes.orders ?? [],
        stateRef.current.tables,
        new Set(settledTimersRef.current.keys())
      ).map((table) => {
        const meta = localMetaRef.current.get(table.id);
        if (!meta || (table.state !== 'running' && table.state !== 'final')) {
          localMetaRef.current.delete(table.id);
          return table;
        }
        return {
          ...table,
          discountPct: meta.discountPct,
          splitWays: meta.splitWays,
          printed: meta.printed,
          paymentMode: meta.paymentMode ?? table.paymentMode,
        };
      });

      const todaySettled = Math.round(
        Number(overviewRes?.orders?.settled_total_with_gst_today_inr ?? 0)
      );

      dispatch({ type: 'SYNC_BACKEND', tables: merged, todaySettled });
    } catch {
      // Offline / fail-open: retain current ledger state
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

    const unsubKitchen = subscribeSseEvents('/api/v1/kitchen/stream', {
      order_confirmed: (payload) => {
        if (payload && typeof payload === 'object' && 'table_number' in payload) {
          const tableNumber = Number((payload as { table_number: unknown }).table_number);
          if (tableNumber >= 1 && tableNumber <= 12) {
            pushToast(tableNumber, `${formatTableLabel(tableNumber)} • Running bill updated`);
          }
        }
        void syncFromBackend();
      },
      order_status_updated: () => void syncFromBackend(),
      table_settled: () => void syncFromBackend(),
    });

    const unsubWaiter = subscribeSseEvents('/api/v1/waiter/stream', {
      waiter_task_created: (payload) => {
        if (payload && typeof payload === 'object') {
          const p = payload as { table_number?: number; task_type?: string };
          if (p.task_type === 'BILL_REQUEST' && typeof p.table_number === 'number') {
            pushToast(p.table_number, `${formatTableLabel(p.table_number)} • Final bill requested`);
          }
        }
        void syncFromBackend();
      },
      waiter_task_updated: () => void syncFromBackend(),
    });

    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    const pollId = window.setInterval(() => {
      void syncFromBackend();
    }, 15_000);

    return () => {
      unsubKitchen();
      unsubWaiter();
      window.clearInterval(interval);
      window.clearInterval(pollId);
      clearAllTimers();
    };
  }, [clearAllTimers, pushToast, syncFromBackend]);

  const { runningCount, finalCount } = deriveLedgerCounts(state.tables);

  // Sync browser tab title with live final bill count
  useEffect(() => {
    document.title = deriveDocumentTitle(finalCount);
  }, [finalCount]);

  const selectTable = useCallback((tableId: number | null) => {
    dispatch({ type: 'SELECT_TABLE', tableId });
  }, []);

  const setDiscount = useCallback((tableId: number, discountPct: 0 | 5 | 10) => {
    const prev = localMetaRef.current.get(tableId);
    localMetaRef.current.set(tableId, {
      discountPct,
      splitWays: prev?.splitWays ?? 1,
      printed: prev?.printed ?? false,
      paymentMode: prev?.paymentMode ?? null,
    });
    dispatch({ type: 'SET_DISCOUNT', tableId, discountPct });
  }, []);

  const setSplit = useCallback((tableId: number, splitWays: 1 | 2 | 3 | 4) => {
    const prev = localMetaRef.current.get(tableId);
    localMetaRef.current.set(tableId, {
      discountPct: prev?.discountPct ?? 0,
      splitWays,
      printed: prev?.printed ?? false,
      paymentMode: prev?.paymentMode ?? null,
    });
    dispatch({ type: 'SET_SPLIT', tableId, splitWays });
  }, []);

  const printBill = useCallback(
    (tableId: number) => {
      const target = stateRef.current.tables.find((t) => t.id === tableId);
      if (!target || (target.state !== 'running' && target.state !== 'final')) {
        return;
      }

      if (stateRef.current.selectedTableId !== tableId) {
        dispatch({ type: 'SELECT_TABLE', tableId });
      }

      if (printTimerRef.current !== null) {
        window.clearTimeout(printTimerRef.current);
        printTimerRef.current = null;
      }

      printSeqRef.current += 1;
      const jobKey = printSeqRef.current;
      setPrintJob({ tableId, jobKey });

      const durationMs = reducedMotion ? 220 : 1600;
      const billLabel = target.billNumber ? `Bill #${target.billNumber}` : target.label;

      printTimerRef.current = window.setTimeout(() => {
        printTimerRef.current = null;
        setPrintJob(null);
        const prev = localMetaRef.current.get(tableId);
        localMetaRef.current.set(tableId, {
          discountPct: prev?.discountPct ?? target.discountPct,
          splitWays: prev?.splitWays ?? target.splitWays,
          printed: true,
          paymentMode: prev?.paymentMode ?? target.paymentMode,
        });
        dispatch({ type: 'MARK_PRINTED', tableId });
        pushToast(tableId, `${billLabel} printed`);
      }, durationMs);
    },
    [pushToast, reducedMotion]
  );

  const markPaid = useCallback(
    async (tableId: number) => {
      clearRunningTimer(tableId);
      clearSettledTimer(tableId);
      localMetaRef.current.delete(tableId);

      if (printJob?.tableId === tableId && printTimerRef.current !== null) {
        window.clearTimeout(printTimerRef.current);
        printTimerRef.current = null;
        setPrintJob(null);
      }

      const paidAt = Date.now();
      setNowMs(paidAt);
      dispatch({ type: 'MARK_PAID', tableId, paidAt });

      const clearTimer = window.setTimeout(() => {
        settledTimersRef.current.delete(tableId);
        dispatch({ type: 'CLEAR_SETTLED', tableId });
      }, 6000);
      settledTimersRef.current.set(tableId, clearTimer);

      try {
        await settleBackendTable(tableId);
        await syncFromBackend();
      } catch {
        void syncFromBackend();
      }
    },
    [clearRunningTimer, clearSettledTimer, printJob?.tableId, syncFromBackend]
  );

  // Recursive offline fallback scheduler for Mock Running Bill
  const scheduleNextRunningItem = useCallback(
    (tableId: number) => {
      clearRunningTimer(tableId);
      const delayMs = 4000 + Math.floor(Math.random() * 2001);

      const timerId = window.setTimeout(() => {
        runningTimersRef.current.delete(tableId);
        const latest = stateRef.current.tables.find((t) => t.id === tableId);
        if (!latest || latest.state !== 'running' || latest.items.length >= 7) {
          return;
        }

        const existingNames = latest.items.map((item) => item.name);
        const nextItem = pickRandomMenuItem(existingNames);
        dispatch({ type: 'ADD_ITEM', tableId, item: nextItem });

        if (latest.items.length + 1 < 7) {
          scheduleNextRunningItem(tableId);
        }
      }, delayMs);

      runningTimersRef.current.set(tableId, timerId);
    },
    [clearRunningTimer]
  );

  const triggerMockRunningBill = useCallback(async () => {
    const vacantCandidates = stateRef.current.tables.filter(
      (t) => t.state === 'vacant'
    );
    const settledCandidates = stateRef.current.tables.filter(
      (t) => t.state === 'settled'
    );
    const candidates =
      vacantCandidates.length > 0 ? vacantCandidates : settledCandidates;

    if (candidates.length === 0) {
      setNoVacantHint(true);
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
      }
      hintTimerRef.current = window.setTimeout(() => {
        setNoVacantHint(false);
        hintTimerRef.current = null;
      }, 2200);
      return;
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    clearRunningTimer(chosen.id);
    clearSettledTimer(chosen.id);

    try {
      const menuRes = backendMenuRef.current.length > 0
        ? { menu: backendMenuRef.current }
        : await fetchBackendMenu();
      const picks = (menuRes.menu ?? [])
        .filter((m) => m.is_available && m.stock_qty >= 2)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);

      if (picks.length > 0) {
        await confirmBackendOrder({
          table_number: chosen.id,
          items: picks.map((m) => ({ menu_item_id: m.id, quantity: 1, modifiers: '' })),
          notes: 'Running Bill Demo Trigger',
        });
        await syncFromBackend();
        dispatch({ type: 'SELECT_TABLE', tableId: chosen.id });
        return;
      }
    } catch {
      // Offline fallback below
    }

    const maxCovers = Math.min(chosen.seats, 5);
    const covers =
      maxCovers <= 2 ? maxCovers : 2 + Math.floor(Math.random() * (maxCovers - 1));
    const itemCount = Math.random() < 0.5 ? 2 : 3;
    const items = generateMockItems(itemCount);
    const billNumber = stateRef.current.nextBillNumber;
    const now = Date.now();

    dispatch({
      type: 'START_RUNNING',
      tableId: chosen.id,
      covers,
      items,
      billNumber,
      seatedAt: now,
    });
    scheduleNextRunningItem(chosen.id);
  }, [clearRunningTimer, clearSettledTimer, scheduleNextRunningItem, syncFromBackend]);

  const triggerMockFinalBill = useCallback(async () => {
    const runningCandidates = stateRef.current.tables.filter(
      (t) => t.state === 'running'
    );

    if (runningCandidates.length > 0) {
      const chosen =
        runningCandidates[Math.floor(Math.random() * runningCandidates.length)];
      clearRunningTimer(chosen.id);

      try {
        await createBackendWaiterTask({
          table_number: chosen.id,
          task_type: 'BILL_REQUEST',
          priority: 'HIGH',
          notes: 'Cashier Desk Final Bill Trigger',
        });
        await syncFromBackend();
        dispatch({ type: 'SELECT_TABLE', tableId: chosen.id });
        return;
      } catch {
        // Offline fallback below
      }

      const paymentMode =
        PAYMENT_MODE_REQUESTS[
          Math.floor(Math.random() * PAYMENT_MODE_REQUESTS.length)
        ];
      const billNumber = chosen.billNumber ?? stateRef.current.nextBillNumber;

      dispatch({
        type: 'FINALIZE_BILL',
        tableId: chosen.id,
        paymentMode,
        billNumber,
      });
      pushToast(chosen.id, `${chosen.label} • Final bill requested`);
      return;
    }

    const vacantCandidates = stateRef.current.tables.filter(
      (t) => t.state === 'vacant' || t.state === 'settled'
    );
    if (vacantCandidates.length === 0) return;

    const chosen =
      vacantCandidates[Math.floor(Math.random() * vacantCandidates.length)];
    clearRunningTimer(chosen.id);
    clearSettledTimer(chosen.id);

    try {
      const menuRes = backendMenuRef.current.length > 0
        ? { menu: backendMenuRef.current }
        : await fetchBackendMenu();
      const picks = (menuRes.menu ?? [])
        .filter((m) => m.is_available && m.stock_qty >= 2)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      if (picks.length > 0) {
        await confirmBackendOrder({
          table_number: chosen.id,
          items: picks.map((m) => ({ menu_item_id: m.id, quantity: 1, modifiers: '' })),
          notes: 'Final Bill Demo Trigger',
        });
        await createBackendWaiterTask({
          table_number: chosen.id,
          task_type: 'BILL_REQUEST',
          priority: 'HIGH',
          notes: 'Cashier Desk Final Bill Trigger',
        });
        await syncFromBackend();
        dispatch({ type: 'SELECT_TABLE', tableId: chosen.id });
        return;
      }
    } catch {
      // Offline fallback below
    }

    const itemCount = 3 + Math.floor(Math.random() * 3);
    const seedItems = generateMockItems(itemCount);
    const maxCovers = Math.min(chosen.seats, 4);
    const covers =
      maxCovers <= 2 ? maxCovers : 2 + Math.floor(Math.random() * (maxCovers - 1));
    const paymentMode =
      PAYMENT_MODE_REQUESTS[
        Math.floor(Math.random() * PAYMENT_MODE_REQUESTS.length)
      ];
    const billNumber = stateRef.current.nextBillNumber;

    dispatch({
      type: 'FINALIZE_BILL',
      tableId: chosen.id,
      paymentMode,
      billNumber,
      seedItems,
      covers,
      seatedAt: Date.now() - 28 * 60_000,
    });
    pushToast(chosen.id, `${chosen.label} • Final bill requested`);
  }, [clearRunningTimer, clearSettledTimer, pushToast, syncFromBackend]);

  const resetFloor = useCallback(async () => {
    clearAllTimers();
    localMetaRef.current.clear();
    const now = Date.now();
    setNowMs(now);
    setToasts([]);
    setPrintJob(null);
    setNoVacantHint(false);

    try {
      const openTables = stateRef.current.tables.filter(
        (t) => t.state === 'running' || t.state === 'final'
      );
      await Promise.all(openTables.map((t) => settleBackendTable(t.id)));
      await syncFromBackend();
    } catch {
      dispatch({
        type: 'RESET_FLOOR',
        tables: createSeedTables(now),
        todaySettled: 0,
      });
    }
  }, [clearAllTimers, syncFromBackend]);

  // Global keyboard shortcuts: P to print selected bill, Esc to clear selection
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.key === 'Escape') {
        if (stateRef.current.selectedTableId !== null) {
          event.preventDefault();
          dispatch({ type: 'SELECT_TABLE', tableId: null });
        }
        return;
      }

      if (
        (event.key === 'p' || event.key === 'P') &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        const selectedId = stateRef.current.selectedTableId;
        if (selectedId === null) return;
        const selectedTable = stateRef.current.tables.find(
          (t) => t.id === selectedId
        );
        if (
          selectedTable &&
          (selectedTable.state === 'running' || selectedTable.state === 'final')
        ) {
          event.preventDefault();
          printBill(selectedId);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [printBill]);

  const selectedTable =
    state.selectedTableId !== null
      ? state.tables.find((t) => t.id === state.selectedTableId) ?? null
      : null;

  return {
    tables: state.tables,
    selectedTableId: state.selectedTableId,
    selectedTable,
    todaySettled: state.todaySettled,
    runningCount,
    finalCount,
    nowMs,
    toasts,
    noVacantHint,
    printJob,
    selectTable,
    setDiscount,
    setSplit,
    printBill,
    markPaid,
    triggerMockRunningBill,
    triggerMockFinalBill,
    resetFloor,
    dismissToast,
  };
}
