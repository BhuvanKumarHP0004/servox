import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { Category, Dish, INITIAL_MENU, mergeBackendMenuWithCurated } from '../data/menu';
import { LanguageMode, VoiceActionResult, VoiceState } from '../data/demoScript';
import { CallAudioConfig, NoiseProfileName } from '../../../audio/proximityVoiceGate';
import {
  fetchBackendMenu,
  getQueryTableNumber,
  subscribeSseEvents,
} from '../../lib/servoxApi';

export interface ServoxState {
  tableNumber: number;
  language: LanguageMode;
  detectedAutoLang: string;
  voiceState: VoiceState;
  noiseProfile: NoiseProfileName;
  activeAudioConfig: CallAudioConfig | null;
  isLiveCallActive: boolean;
  liveTranscript: string;
  spokenReply: string | null;
  cart: Record<string, number>;
  dishNotes: Record<string, string>;
  drawerOpen: boolean;
  plateSheetOpen: boolean;
  plateSheetMode: 'plate' | 'final-bill';
  activeCategory: 'All' | Category;
  availableOnly: boolean;
  voiceFilter: string[];
  recentlyAdded: string[];
  suggestionDishId: string | null;
  highlightedDishId: string | null;
  highlightReady: boolean;
  medallionCaption: string | null;
  stubBumpTick: number;
  activeScenarioIdx: number;
  menuItems: Dish[];
}

export type ServoxAction =
  | { type: 'SET_TABLE_NUMBER'; tableNumber: number }
  | { type: 'SYNC_MENU_ITEMS'; items: Dish[] }
  | { type: 'SET_LANGUAGE'; language: LanguageMode }
  | { type: 'SET_DETECTED_LANG'; label: string }
  | { type: 'SET_VOICE_STATE'; voiceState: VoiceState }
  | { type: 'SET_NOISE_PROFILE'; profile: NoiseProfileName }
  | { type: 'SET_CALL_AUDIO_CONFIG'; audioConfig: CallAudioConfig | null; active: boolean }
  | { type: 'SET_TRANSCRIPT'; text: string }
  | { type: 'SET_REPLY'; text: string | null }
  | { type: 'UPDATE_CART'; dishId: string; delta: number }
  | { type: 'SET_CART_QTY'; dishId: string; qty: number }
  | { type: 'CLEAR_CART' }
  | { type: 'ADD_NOTE'; dishId: string; note: string }
  | { type: 'SET_DRAWER_OPEN'; open: boolean }
  | { type: 'SET_PLATE_SHEET_OPEN'; open: boolean; mode?: 'plate' | 'final-bill' }
  | { type: 'SET_CATEGORY'; category: 'All' | Category }
  | { type: 'TOGGLE_AVAILABLE_ONLY'; value?: boolean }
  | { type: 'REMOVE_VOICE_FILTER'; tag: string }
  | { type: 'CLEAR_VOICE_FILTERS' }
  | { type: 'DISMISS_RECENT'; dishId: string }
  | { type: 'DISMISS_SUGGESTION' }
  | { type: 'SET_HIGHLIGHTED_DISH'; dishId: string | null }
  | { type: 'SET_MEDALLION_CAPTION'; caption: string | null }
  | { type: 'APPLY_VOICE_RESULT'; result: VoiceActionResult }
  | { type: 'ADVANCE_SCENARIO'; nextIdx: number }
  | { type: 'LIVE_TICK_AVAILABILITY' };

const initialState: ServoxState = {
  tableNumber: getQueryTableNumber(4),
  language: 'auto',
  detectedAutoLang: 'EN',
  voiceState: 'idle',
  noiseProfile: 'loud_venue',
  activeAudioConfig: null,
  isLiveCallActive: false,
  liveTranscript: '',
  spokenReply: null,
  cart: {},
  dishNotes: {},
  drawerOpen: false,
  plateSheetOpen: false,
  plateSheetMode: 'plate',
  activeCategory: 'All',
  availableOnly: false,
  voiceFilter: [],
  recentlyAdded: [],
  suggestionDishId: null,
  highlightedDishId: null,
  highlightReady: false,
  medallionCaption: null,
  stubBumpTick: 0,
  activeScenarioIdx: 0,
  menuItems: INITIAL_MENU,
};

function pushRecent(existing: string[], ids: string[]): string[] {
  let next = [...existing];
  for (const id of ids) {
    // Move newly added/updated item to the end so it always surfaces in the latest visible Polaroid slots
    next = next.filter((item) => item !== id);
    next.push(id);
  }
  return next;
}

function servoxReducer(state: ServoxState, action: ServoxAction): ServoxState {
  switch (action.type) {
    case 'SET_TABLE_NUMBER':
      return { ...state, tableNumber: action.tableNumber };

    case 'SYNC_MENU_ITEMS':
      return { ...state, menuItems: action.items };

    case 'SET_LANGUAGE':
      return { ...state, language: action.language };

    case 'SET_DETECTED_LANG':
      return { ...state, detectedAutoLang: action.label };

    case 'SET_VOICE_STATE':
      return { ...state, voiceState: action.voiceState };

    case 'SET_NOISE_PROFILE':
      return { ...state, noiseProfile: action.profile };

    case 'SET_CALL_AUDIO_CONFIG':
      return {
        ...state,
        activeAudioConfig: action.audioConfig,
        isLiveCallActive: action.active,
      };

    case 'SET_TRANSCRIPT':
      return { ...state, liveTranscript: action.text };

    case 'SET_REPLY':
      return { ...state, spokenReply: action.text };

    case 'UPDATE_CART': {
      const current = state.cart[action.dishId] ?? 0;
      const nextQty = Math.max(0, current + action.delta);
      const nextCart = { ...state.cart };
      let nextRecent = state.recentlyAdded;
      if (nextQty === 0) {
        delete nextCart[action.dishId];
        nextRecent = nextRecent.filter((id) => id !== action.dishId);
      } else {
        nextCart[action.dishId] = nextQty;
        if (current === 0 && action.delta > 0) {
          nextRecent = pushRecent(nextRecent, [action.dishId]);
        } else if (!nextRecent.includes(action.dishId)) {
          nextRecent = pushRecent(nextRecent, [action.dishId]);
        }
      }
      return {
        ...state,
        cart: nextCart,
        recentlyAdded: nextRecent,
        stubBumpTick: action.delta > 0 ? state.stubBumpTick + 1 : state.stubBumpTick,
      };
    }

    case 'SET_CART_QTY': {
      const nextCart = { ...state.cart };
      let nextRecent = state.recentlyAdded;
      if (action.qty <= 0) {
        delete nextCart[action.dishId];
        nextRecent = nextRecent.filter((id) => id !== action.dishId);
      } else {
        nextCart[action.dishId] = action.qty;
        if (!nextRecent.includes(action.dishId)) {
          nextRecent = pushRecent(nextRecent, [action.dishId]);
        }
      }
      return {
        ...state,
        cart: nextCart,
        recentlyAdded: nextRecent,
        stubBumpTick: state.stubBumpTick + 1,
      };
    }

    case 'CLEAR_CART':
      return {
        ...state,
        cart: {},
        dishNotes: {},
        recentlyAdded: [],
      };

    case 'ADD_NOTE':
      return {
        ...state,
        dishNotes: { ...state.dishNotes, [action.dishId]: action.note },
      };

    case 'SET_DRAWER_OPEN':
      return { ...state, drawerOpen: action.open };

    case 'SET_PLATE_SHEET_OPEN':
      return {
        ...state,
        plateSheetOpen: action.open,
        plateSheetMode: action.mode ?? state.plateSheetMode,
      };

    case 'SET_CATEGORY':
      return { ...state, activeCategory: action.category };

    case 'TOGGLE_AVAILABLE_ONLY':
      return {
        ...state,
        availableOnly: action.value !== undefined ? action.value : !state.availableOnly,
      };

    case 'REMOVE_VOICE_FILTER':
      return {
        ...state,
        voiceFilter: state.voiceFilter.filter((f) => f !== action.tag),
      };

    case 'CLEAR_VOICE_FILTERS':
      return { ...state, voiceFilter: [], highlightReady: false };

    case 'DISMISS_RECENT':
      return {
        ...state,
        recentlyAdded: state.recentlyAdded.filter((id) => id !== action.dishId),
      };

    case 'DISMISS_SUGGESTION':
      return { ...state, suggestionDishId: null };

    case 'SET_HIGHLIGHTED_DISH':
      return { ...state, highlightedDishId: action.dishId };

    case 'SET_MEDALLION_CAPTION':
      return { ...state, medallionCaption: action.caption };

    case 'ADVANCE_SCENARIO':
      return { ...state, activeScenarioIdx: action.nextIdx };

    case 'APPLY_VOICE_RESULT': {
      const { result } = action;
      const nextCart = { ...state.cart };
      const addedIds: string[] = [];

      if (result.addItems && result.addItems.length > 0) {
        for (const item of result.addItems) {
          nextCart[item.dishId] = (nextCart[item.dishId] ?? 0) + item.qty;
          addedIds.push(item.dishId);
        }
      }

      const nextNotes = { ...state.dishNotes };
      if (result.attachNote) {
        nextNotes[result.attachNote.dishId] = result.attachNote.note;
        if (!nextCart[result.attachNote.dishId]) {
          nextCart[result.attachNote.dishId] = 1;
        }
        addedIds.push(result.attachNote.dishId);
      }

      return {
        ...state,
        cart: nextCart,
        dishNotes: nextNotes,
        recentlyAdded: pushRecent(state.recentlyAdded, addedIds),
        drawerOpen: result.openDrawer !== undefined ? result.openDrawer : state.drawerOpen,
        activeCategory: result.setCategory ?? state.activeCategory,
        availableOnly:
          result.setAvailableOnly !== undefined ? result.setAvailableOnly : state.availableOnly,
        voiceFilter: result.setVoiceFilter ?? state.voiceFilter,
        highlightReady: result.highlightReady ?? false,
        highlightedDishId: result.highlightDishId ?? state.highlightedDishId,
        suggestionDishId: result.suggestionDishId ?? null,
        spokenReply: result.replyText,
        medallionCaption: result.medallionCaption ?? null,
        stubBumpTick: addedIds.length > 0 ? state.stubBumpTick + 1 : state.stubBumpTick,
      };
    }

    case 'LIVE_TICK_AVAILABILITY': {
      // Simulate real-time kitchen availability updates every ~17s without touching sold-out items in cart
      const candidates = state.menuItems.filter(
        (d) => d.availability.status !== 'soldout' && !(state.cart[d.id] > 0)
      );
      if (candidates.length === 0) return state;
      const pick = candidates[Math.floor(Math.random() * candidates.length)];

      const nextItems = state.menuItems.map((dish) => {
        if (dish.id !== pick.id) return dish;
        if (dish.availability.status === 'ready') {
          if (dish.availability.etaMin > 4 && Math.random() > 0.35) {
            return {
              ...dish,
              availability: { status: 'ready' as const, etaMin: dish.availability.etaMin - 1 },
            };
          }
          return {
            ...dish,
            availability: { status: 'low' as const, left: 2 },
          };
        }
        if (dish.availability.status === 'low') {
          return {
            ...dish,
            availability: { status: 'ready' as const, etaMin: 8 },
          };
        }
        return dish;
      });

      return { ...state, menuItems: nextItems };
    }

    default:
      return state;
  }
}

interface ServoxContextValue {
  state: ServoxState;
  dispatch: React.Dispatch<ServoxAction>;
  cartCount: number;
  cartTotal: number;
  formattedTotal: string;
}

const ServoxContext = createContext<ServoxContextValue | null>(null);

const inrFormatter = new Intl.NumberFormat('en-IN');

export function ServoxProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(servoxReducer, initialState);
  const tableNumberRef = useRef(state.tableNumber);
  tableNumberRef.current = state.tableNumber;

  // Hydrate menu from live backend and refresh on Kitchen SSE events (86 toggle / order confirmed / settled)
  useEffect(() => {
    let active = true;

    const syncMenu = async () => {
      try {
        const res = await fetchBackendMenu();
        if (!active || !Array.isArray(res.menu)) return;
        dispatch({
          type: 'SYNC_MENU_ITEMS',
          items: mergeBackendMenuWithCurated(res.menu, INITIAL_MENU),
        });
      } catch {
        // Offline / fallback mode retains INITIAL_MENU
      }
    };

    void syncMenu();
    const unsubscribe = subscribeSseEvents('/api/v1/kitchen/stream', {
      menu_86_toggled: () => {
        void syncMenu();
      },
      order_confirmed: () => {
        void syncMenu();
      },
      table_settled: (payload) => {
        const settledTable =
          payload && typeof payload === 'object' && 'table_number' in payload
            ? Number((payload as { table_number: unknown }).table_number)
            : null;
        if (settledTable === tableNumberRef.current) {
          dispatch({ type: 'CLEAR_CART' });
        }
        void syncMenu();
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Auto-clear medallion caption after 3.2 seconds
  useEffect(() => {
    if (!state.medallionCaption) return;
    const id = window.setTimeout(() => {
      dispatch({ type: 'SET_MEDALLION_CAPTION', caption: null });
    }, 3200);
    return () => window.clearTimeout(id);
  }, [state.medallionCaption]);

  // Auto-clear dish highlight pulse after 4 seconds
  useEffect(() => {
    if (!state.highlightedDishId) return;
    const id = window.setTimeout(() => {
      dispatch({ type: 'SET_HIGHLIGHTED_DISH', dishId: null });
    }, 4000);
    return () => window.clearTimeout(id);
  }, [state.highlightedDishId]);

  const { cartCount, cartTotal, formattedTotal } = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const [dishId, qty] of Object.entries(state.cart)) {
      if (qty <= 0) continue;
      const dish = state.menuItems.find((d) => d.id === dishId);
      if (!dish) continue;
      count += qty;
      total += dish.price * qty;
    }
    return {
      cartCount: count,
      cartTotal: total,
      formattedTotal: `₹${inrFormatter.format(total)}`,
    };
  }, [state.cart, state.menuItems]);

  const value = useMemo(
    () => ({ state, dispatch, cartCount, cartTotal, formattedTotal }),
    [state, cartCount, cartTotal, formattedTotal]
  );

  return React.createElement(ServoxContext.Provider, { value }, children);
}

export function useServox(): ServoxContextValue {
  const ctx = useContext(ServoxContext);
  if (!ctx) throw new Error('useServox must be used inside ServoxProvider');
  return ctx;
}
