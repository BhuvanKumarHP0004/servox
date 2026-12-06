import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createSeedTables, generateVoiceOrderLines } from '../data/seedTables';
import { formatINR } from '../lib/format';
import type { OrderLine, TableData, ToastItem, WaiterState } from '../types';

type WaiterAction =
  | { type: 'SET_STATE'; tableId: number; state: WaiterState; billAmount?: number | null; restoreItems?: OrderLine[]; covers?: number; seatedAt?: number }
  | { type: 'ADD_ITEM'; tableId: number; item: OrderLine }
  | { type: 'MARK_COLLECTED'; tableId: number }
  | { type: 'MARK_PAID'; tableId: number; paidAt: number }
  | { type: 'SETTLE_ORDERING'; tableId: number }
  | { type: 'RESET_ALL'; nowMs: number };

function waiterReducer(tables: TableData[], action: WaiterAction): TableData[] {
  switch (action.type) {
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
      return tables.map((t) => (t.id !== action.tableId ? t : { ...t, state: 'normal' }));
    case 'MARK_PAID':
      return tables.map((t) =>
        t.id !== action.tableId ? t : { ...t, state: 'normal', items: [], billAmount: null, seatedAt: action.paidAt, lastServedAt: action.paidAt }
      );
    case 'SETTLE_ORDERING':
      return tables.map((t) => (t.id !== action.tableId || t.state !== 'ordering' ? t : { ...t, state: 'normal' }));
    case 'RESET_ALL':
      return createSeedTables(action.nowMs);
    default:
      return tables;
  }
}

const BASE_TITLE = 'Servox • Waiter Hub';

export function useWaiterHub() {
  const [tables, dispatch] = useReducer(waiterReducer, null, () => createSeedTables(Date.now()));
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [highlightedTableId, setHighlightedTableId] = useState<number | null>(null);

  const tablesRef = useRef(tables);
  tablesRef.current = tables;

  const voiceTimersRef = useRef<Map<number, number[]>>(new Map());
  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const highlightTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef(0);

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

  useEffect(() => clearAllTimers, [clearAllTimers]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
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

  const markCollected = useCallback((tableId: number) => dispatch({ type: 'MARK_COLLECTED', tableId }), []);

  const markPaid = useCallback((tableId: number) => {
    const paidAt = Date.now();
    setNowMs(paidAt);
    dispatch({ type: 'MARK_PAID', tableId, paidAt });
  }, []);

  const triggerMockKitchenDone = useCallback(() => {
    clearTableVoiceTimers(4);
    const currentT4 = tablesRef.current.find((t) => t.id === 4);
    const seededT4 = createSeedTables(Date.now()).find((t) => t.id === 4)!;
    const restoreItems = currentT4 && currentT4.items.length > 0 ? currentT4.items : seededT4.items;
    if (currentT4 && currentT4.state !== 'normal') {
      dispatch({ type: 'SET_STATE', tableId: 4, state: 'normal', restoreItems });
    }
    dispatch({
      type: 'SET_STATE',
      tableId: 4,
      state: 'collect',
      restoreItems,
      covers: currentT4 && currentT4.covers > 0 ? currentT4.covers : 4,
      seatedAt: currentT4?.seatedAt ?? seededT4.seatedAt ?? Date.now(),
    });
    pushToast(4, 'Table 04 • Order ready at pass');
  }, [clearTableVoiceTimers, pushToast]);

  const triggerMockCashierBill = useCallback(() => {
    clearTableVoiceTimers(8);
    const currentT8 = tablesRef.current.find((t) => t.id === 8);
    const seededT8 = createSeedTables(Date.now()).find((t) => t.id === 8)!;
    const restoreItems = currentT8 && currentT8.items.length > 0 ? currentT8.items : seededT8.items;
    dispatch({
      type: 'SET_STATE',
      tableId: 8,
      state: 'bill',
      billAmount: 1365,
      restoreItems,
      covers: currentT8 && currentT8.covers > 0 ? currentT8.covers : 4,
      seatedAt: currentT8?.seatedAt ?? seededT8.seatedAt ?? Date.now(),
    });
    pushToast(8, `Table 08 • Bill generated (${formatINR(1365)})`);
  }, [clearTableVoiceTimers, pushToast]);

  const triggerMockVoiceOrder = useCallback(() => {
    const activeNormal = tablesRef.current.filter((t) => t.state === 'normal' && !t.vacant);
    const fallbackNormal = tablesRef.current.filter((t) => t.state === 'normal');
    const candidates = activeNormal.length > 0 ? activeNormal : fallbackNormal;
    if (candidates.length === 0) return;

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    clearTableVoiceTimers(chosen.id);
    const dishCount = Math.random() > 0.45 ? 3 : 2;
    const streamItems = generateVoiceOrderLines(dishCount, chosen.items.map((i) => i.name));
    dispatch({
      type: 'SET_STATE',
      tableId: chosen.id,
      state: 'ordering',
      covers: chosen.covers > 0 ? chosen.covers : Math.min(chosen.seats, 2),
      seatedAt: chosen.seatedAt ?? Date.now(),
    });

    const timerIds: number[] = [];
    const stepDelay = Math.floor(4800 / streamItems.length);
    streamItems.forEach((item, idx) => {
      timerIds.push(window.setTimeout(() => dispatch({ type: 'ADD_ITEM', tableId: chosen.id, item }), (idx + 1) * stepDelay));
    });
    timerIds.push(
      window.setTimeout(() => {
        dispatch({ type: 'SETTLE_ORDERING', tableId: chosen.id });
        voiceTimersRef.current.delete(chosen.id);
      }, 6000)
    );
    voiceTimersRef.current.set(chosen.id, timerIds);
    pushToast(chosen.id, `${chosen.label} • Voice order started`);
  }, [clearTableVoiceTimers, pushToast]);

  const resetAll = useCallback(() => {
    clearAllTimers();
    const now = Date.now();
    setNowMs(now);
    setToasts([]);
    setHighlightedTableId(null);
    dispatch({ type: 'RESET_ALL', nowMs: now });
  }, [clearAllTimers]);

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
