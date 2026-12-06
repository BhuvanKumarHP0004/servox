import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  createSeedTables,
  INITIAL_SETTLED_TOTAL_RUPEES,
} from '../data/seedLedger';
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
  | { type: 'RESET_FLOOR'; nowMs: number };

function createInitialState(nowMs: number): BillingDeskState {
  return {
    tables: createSeedTables(nowMs),
    selectedTableId: 8,
    todaySettled: INITIAL_SETTLED_TOTAL_RUPEES,
    nextBillNumber: 2043,
  };
}

function billingReducer(
  state: BillingDeskState,
  action: BillingAction
): BillingDeskState {
  switch (action.type) {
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
      return createInitialState(action.nowMs);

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
  const [state, dispatch] = useReducer(billingReducer, null, () =>
    createInitialState(Date.now())
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [noVacantHint, setNoVacantHint] = useState(false);
  const [printJob, setPrintJob] = useState<PrintJob | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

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

  useEffect(() => clearAllTimers, [clearAllTimers]);

  // Live clock ticks every second (updates HH:MM and elapsed minutes seamlessly)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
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

  const { runningCount, finalCount } = deriveLedgerCounts(state.tables);

  // Sync browser tab title with live final bill count
  useEffect(() => {
    document.title = deriveDocumentTitle(finalCount);
  }, [finalCount]);

  const selectTable = useCallback((tableId: number | null) => {
    dispatch({ type: 'SELECT_TABLE', tableId });
  }, []);

  const setDiscount = useCallback((tableId: number, discountPct: 0 | 5 | 10) => {
    dispatch({ type: 'SET_DISCOUNT', tableId, discountPct });
  }, []);

  const setSplit = useCallback((tableId: number, splitWays: 1 | 2 | 3 | 4) => {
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
        dispatch({ type: 'MARK_PRINTED', tableId });
        pushToast(tableId, `${billLabel} printed`);
      }, durationMs);
    },
    [pushToast, reducedMotion]
  );

  const markPaid = useCallback(
    (tableId: number) => {
      clearRunningTimer(tableId);
      clearSettledTimer(tableId);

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
    },
    [clearRunningTimer, clearSettledTimer, printJob?.tableId]
  );

  // Recursive scheduler for Mock Running Bill item additions (every 4-6s, up to ~7 items)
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

  const triggerMockRunningBill = useCallback(() => {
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
  }, [clearRunningTimer, clearSettledTimer, scheduleNextRunningItem]);

  const triggerMockFinalBill = useCallback(() => {
    const runningCandidates = stateRef.current.tables.filter(
      (t) => t.state === 'running'
    );

    if (runningCandidates.length > 0) {
      const chosen =
        runningCandidates[Math.floor(Math.random() * runningCandidates.length)];
      clearRunningTimer(chosen.id);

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

    // No running table exists: seed a vacant (or settled) table with 3-5 items and finalize directly
    const vacantCandidates = stateRef.current.tables.filter(
      (t) => t.state === 'vacant' || t.state === 'settled'
    );
    if (vacantCandidates.length === 0) {
      return;
    }

    const chosen =
      vacantCandidates[Math.floor(Math.random() * vacantCandidates.length)];
    clearRunningTimer(chosen.id);
    clearSettledTimer(chosen.id);

    const itemCount = 3 + Math.floor(Math.random() * 3); // 3 to 5 items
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
  }, [clearRunningTimer, clearSettledTimer, pushToast]);

  const resetFloor = useCallback(() => {
    clearAllTimers();
    const now = Date.now();
    setNowMs(now);
    setToasts([]);
    setPrintJob(null);
    setNoVacantHint(false);
    dispatch({ type: 'RESET_FLOOR', nowMs: now });
  }, [clearAllTimers]);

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
