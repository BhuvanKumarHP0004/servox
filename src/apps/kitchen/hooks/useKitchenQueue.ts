import { useCallback, useEffect, useReducer, useRef } from 'react';
import {
  createInitialSeedTables,
  formatKotNumber,
  generateRandomOrderItems,
} from '../data/kdsData';
import type { KdsState, OrderItem } from '../types';

type KdsAction =
  | { type: 'START_ORDERING'; tableNumber: number }
  | { type: 'APPEND_ITEM'; tableNumber: number; item: OrderItem }
  | { type: 'FINALIZE_ORDER'; tableNumber: number; orderedAt: number }
  | { type: 'MARK_FINISHED'; tableNumber: number };

function kdsReducer(state: KdsState, action: KdsAction): KdsState {
  switch (action.type) {
    case 'START_ORDERING': {
      const kotNumber = formatKotNumber(state.nextKotSequence);
      return {
        nextKotSequence: state.nextKotSequence + 1,
        tables: state.tables.map((t) =>
          t.tableNumber === action.tableNumber
            ? { ...t, status: 'ordering', kotNumber, items: [], orderedAt: null }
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
            ? { ...t, status: 'placed', orderedAt: action.orderedAt }
            : t
        ),
      };
    }
    case 'MARK_FINISHED': {
      return {
        ...state,
        tables: state.tables.map((t) =>
          t.tableNumber === action.tableNumber
            ? { ...t, status: 'clear', items: [], orderedAt: null }
            : t
        ),
      };
    }
    default:
      return state;
  }
}

function randomStreamDelayMs(): number {
  return 900 + Math.floor(Math.random() * 500);
}

export function useKitchenQueue() {
  const [state, dispatch] = useReducer(kdsReducer, null, () =>
    createInitialSeedTables(Date.now())
  );

  const timersByTableRef = useRef<Map<number, number[]>>(new Map());
  const tablesRef = useRef(state.tables);
  tablesRef.current = state.tables;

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

  const scheduleItemStream = useCallback(
    (tableNumber: number, itemsToStream: OrderItem[]) => {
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

      const finalizeTimer = window.setTimeout(() => {
        dispatch({ type: 'FINALIZE_ORDER', tableNumber, orderedAt: Date.now() });
        timersByTableRef.current.delete(tableNumber);
      }, cumulativeMs + 1200);
      timerIds.push(finalizeTimer);

      timersByTableRef.current.set(tableNumber, timerIds);
    },
    [clearTableTimers]
  );

  useEffect(() => {
    const table2 = tablesRef.current.find((t) => t.tableNumber === 2);
    if (table2 && table2.status === 'ordering') {
      const remainingCount = Math.random() > 0.5 ? 2 : 1;
      const existingNames = table2.items.map((i) => i.name);
      const extraItems = generateRandomOrderItems(remainingCount, existingNames);
      scheduleItemStream(2, extraItems);
    }
    return () => clearAllTimers();
  }, [clearAllTimers, scheduleItemStream]);

  const startNewVoiceOrder = useCallback(() => {
    const clearTables = tablesRef.current.filter((t) => t.status === 'clear');
    if (clearTables.length === 0) return false;

    const chosen = clearTables[Math.floor(Math.random() * clearTables.length)];
    const dishCount = Math.random() > 0.45 ? 4 : 3;
    const itemsToStream = generateRandomOrderItems(dishCount);

    tablesRef.current = tablesRef.current.map((t) =>
      t.tableNumber === chosen.tableNumber ? { ...t, status: 'ordering' } : t
    );

    dispatch({ type: 'START_ORDERING', tableNumber: chosen.tableNumber });
    scheduleItemStream(chosen.tableNumber, itemsToStream);
    return true;
  }, [scheduleItemStream]);

  const markFinished = useCallback(
    (tableNumber: number) => {
      clearTableTimers(tableNumber);
      tablesRef.current = tablesRef.current.map((t) =>
        t.tableNumber === tableNumber ? { ...t, status: 'clear' } : t
      );
      dispatch({ type: 'MARK_FINISHED', tableNumber });
    },
    [clearTableTimers]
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
