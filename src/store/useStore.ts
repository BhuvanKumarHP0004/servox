import { create } from 'zustand';
import {
  LanguageOption,
  ResolvedLocale,
  resolveLocale,
  t,
} from '../data/i18n';
import { CartLine, INITIAL_MENU, MenuFilterCategory, MenuItem } from '../data/menu';
import { formatINR } from '../lib/format';
import { calculateCartPricing, UNLOCK_THRESHOLD } from '../lib/pricing';
import { matchVoiceIntent, speakReply } from '../lib/voiceEngine';

export type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking';
export type OrderStatus = 'browsing' | 'ordered' | 'bill_requested';

export interface ContextualChip {
  label: string;
  itemId: string;
}

interface ServoxStore {
  menu: MenuItem[];
  cart: CartLine[];
  language: LanguageOption;
  detectedLocale: ResolvedLocale;
  voiceState: VoiceState;
  voiceAmplitude: number;
  userTranscript: string;
  agentReplyFull: string;
  agentReplyVisibleWords: number;
  contextualChip: ContextualChip | null;
  isMenuOpen: boolean;
  isBillOpen: boolean;
  activeCategory: MenuFilterCategory;
  vegOnly: boolean;
  availableOnly: boolean;
  searchQuery: string;
  orderStatus: OrderStatus;
  toastMessage: string | null;
  lastAddedId: string | null;
  flaggedSoldOutIds: string[];
  demoExpanded: boolean;

  // UI & Filters
  setLanguage: (lang: LanguageOption) => void;
  cycleLanguage: () => void;
  setMenuOpen: (open: boolean) => void;
  setBillOpen: (open: boolean) => void;
  setActiveCategory: (cat: MenuFilterCategory) => void;
  toggleVegOnly: () => void;
  toggleAvailableOnly: () => void;
  setSearchQuery: (q: string) => void;
  setDemoExpanded: (open: boolean) => void;
  showToast: (msg: string) => void;
  clearToast: () => void;

  // Cart & Pricing Actions
  addItem: (
    itemId: string,
    opts?: { claimUnlock?: boolean; davara?: boolean }
  ) => { ok: boolean; reason?: 'soldout' | 'capped' };
  decrementItem: (itemId: string) => void;
  removeItem: (itemId: string) => void;
  toggleUpgrade: (
    itemId: string,
    upgrade: 'davara' | 'cheeseGarlic' | 'sharing'
  ) => void;
  claimUnlockReward: (itemId: string) => void;
  placeOrder: () => void;
  requestFinalBill: () => void;

  // Live signals & Voice
  setVoiceState: (state: VoiceState) => void;
  setVoiceAmplitude: (amp: number) => void;
  setUserTranscript: (text: string) => void;
  streamAgentReply: (text: string, chip?: ContextualChip | null) => void;
  processVoiceTranscript: (transcript: string, speakOut?: boolean) => void;
  jitterSocialProof: () => void;

  // Demo Simulator
  pushCartPast280: () => void;
  dropItemLowStock: () => void;
  otherTableOrders: () => void;
  sellOutItem: () => void;
  fillCart4Plus: () => void;
  previewFinalBill: () => void;
  resetDemo: () => void;
}

let streamTimerId: number | null = null;
let thinkTimerId: number | null = null;
let toastTimerId: number | null = null;
let stampTimerId: number | null = null;

function clearVoiceTimers() {
  if (streamTimerId !== null) {
    window.clearInterval(streamTimerId);
    streamTimerId = null;
  }
  if (thinkTimerId !== null) {
    window.clearTimeout(thinkTimerId);
    thinkTimerId = null;
  }
}

const LANGUAGE_CYCLE: LanguageOption[] = ['auto', 'hinglish', 'kn', 'ta'];

export const useStore = create<ServoxStore>((set, get) => ({
  menu: INITIAL_MENU.map((m) => ({ ...m })),
  cart: [],
  language: 'auto',
  detectedLocale: 'en',
  voiceState: 'idle',
  voiceAmplitude: 0.15,
  userTranscript: '',
  agentReplyFull: t('greeting', 'en'),
  agentReplyVisibleWords: t('greeting', 'en').split(/\s+/).length,
  contextualChip: null,
  isMenuOpen: false,
  isBillOpen: false,
  activeCategory: 'All',
  vegOnly: false,
  availableOnly: false,
  searchQuery: '',
  orderStatus: 'browsing',
  toastMessage: null,
  lastAddedId: null,
  flaggedSoldOutIds: [],
  demoExpanded: false,

  showToast: (msg) => {
    if (toastTimerId !== null) {
      window.clearTimeout(toastTimerId);
    }
    set({ toastMessage: msg });
    toastTimerId = window.setTimeout(() => {
      set({ toastMessage: null });
    }, 3600);
  },

  clearToast: () => set({ toastMessage: null }),

  setLanguage: (language) => {
    const resolved = resolveLocale(language, language === 'auto' ? 'en' : language);
    const greeting = t('greeting', resolved);
    clearVoiceTimers();
    set({
      language,
      detectedLocale: resolved,
      voiceState: 'idle',
      userTranscript: '',
      agentReplyFull: greeting,
      agentReplyVisibleWords: greeting.split(/\s+/).length,
      contextualChip: null,
    });
  },

  cycleLanguage: () => {
    const current = get().language;
    const idx = LANGUAGE_CYCLE.indexOf(current);
    const next = LANGUAGE_CYCLE[(idx + 1) % LANGUAGE_CYCLE.length];
    get().setLanguage(next);
  },

  setMenuOpen: (isMenuOpen) => set({ isMenuOpen }),
  setBillOpen: (isBillOpen) => set({ isBillOpen }),
  setActiveCategory: (activeCategory) => set({ activeCategory }),
  toggleVegOnly: () => set((s) => ({ vegOnly: !s.vegOnly })),
  toggleAvailableOnly: () => set((s) => ({ availableOnly: !s.availableOnly })),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setDemoExpanded: (demoExpanded) => set({ demoExpanded }),

  addItem: (itemId, opts) => {
    const { menu, cart, showToast } = get();
    const item = menu.find((m) => m.id === itemId);
    if (!item || item.status === 'soldout' || item.stock <= 0) {
      showToast(`${item?.name ?? 'Dish'} is sold out for today.`);
      return { ok: false, reason: 'soldout' };
    }

    const existing = cart.find((c) => c.itemId === itemId);
    const currentQty = existing?.qty ?? 0;

    if (currentQty >= item.stock) {
      showToast(`That was the last portion of ${item.name}.`);
      return { ok: false, reason: 'capped' };
    }

    let nextCart: CartLine[];
    if (existing) {
      nextCart = cart.map((c) =>
        c.itemId === itemId
          ? {
              ...c,
              qty: c.qty + 1,
              upgrades: {
                ...c.upgrades,
                ...(opts?.davara ? { davara: true } : {}),
              },
              claimedUnlock: opts?.claimUnlock ? true : c.claimedUnlock,
            }
          : c
      );
    } else {
      nextCart = [
        ...cart,
        {
          itemId,
          qty: 1,
          upgrades: {
            ...(opts?.davara ? { davara: true } : {}),
          },
          claimedUnlock: Boolean(opts?.claimUnlock),
        },
      ];
    }

    // Check if adding this hit the stock cap
    if (currentQty + 1 === item.stock && item.stock <= 4) {
      showToast(`That was the last portion of ${item.name}!`);
    }

    if (stampTimerId !== null) window.clearTimeout(stampTimerId);
    set({
      cart: nextCart,
      lastAddedId: itemId,
      flaggedSoldOutIds: get().flaggedSoldOutIds.filter((id) => id !== itemId),
      orderStatus: get().orderStatus === 'bill_requested' ? 'browsing' : get().orderStatus,
    });
    stampTimerId = window.setTimeout(() => {
      set({ lastAddedId: null });
    }, 550);

    return { ok: true };
  },

  decrementItem: (itemId) => {
    const { cart, menu, showToast } = get();
    const existing = cart.find((c) => c.itemId === itemId);
    if (!existing) return;

    const wasClaimed = cart.some((c) => c.claimedUnlock);
    let nextCart = cart
      .map((c) => (c.itemId === itemId ? { ...c, qty: c.qty - 1 } : c))
      .filter((c) => c.qty > 0);

    // Check Engine 1 unlock reversion
    if (wasClaimed) {
      const summary = calculateCartPricing(nextCart, menu);
      if (!summary.isUnlocked) {
        nextCart = nextCart.map((c) =>
          c.claimedUnlock ? { ...c, claimedUnlock: false } : c
        );
        const needed = Math.max(1, UNLOCK_THRESHOLD - summary.qualifyingSubtotal);
        showToast(`Reward locked again. Add ${formatINR(needed)} to bring it back.`);
      }
    }

    set({
      cart: nextCart,
      flaggedSoldOutIds: get().flaggedSoldOutIds.filter((id) => id !== itemId),
    });
  },

  removeItem: (itemId) => {
    const { cart, menu, showToast } = get();
    const wasClaimed = cart.some((c) => c.claimedUnlock);
    let nextCart = cart.filter((c) => c.itemId !== itemId);

    if (wasClaimed) {
      const summary = calculateCartPricing(nextCart, menu);
      if (!summary.isUnlocked) {
        nextCart = nextCart.map((c) =>
          c.claimedUnlock ? { ...c, claimedUnlock: false } : c
        );
        const needed = Math.max(1, UNLOCK_THRESHOLD - summary.qualifyingSubtotal);
        showToast(`Reward locked again. Add ${formatINR(needed)} to bring it back.`);
      }
    }

    set({
      cart: nextCart,
      flaggedSoldOutIds: get().flaggedSoldOutIds.filter((id) => id !== itemId),
    });
  },

  toggleUpgrade: (itemId, upgrade) => {
    const { cart, menu, showToast } = get();
    const wasClaimed = cart.some((c) => c.claimedUnlock);

    let nextCart = cart.map((c) => {
      if (upgrade === 'sharing') {
        const currentSharing = cart.some((line) => line.upgrades.sharing);
        return {
          ...c,
          upgrades: { ...c.upgrades, sharing: !currentSharing },
        };
      }
      if (c.itemId !== itemId) return c;
      return {
        ...c,
        upgrades: {
          ...c.upgrades,
          [upgrade]: !c.upgrades[upgrade],
        },
      };
    });

    if (wasClaimed) {
      const summary = calculateCartPricing(nextCart, menu);
      if (!summary.isUnlocked) {
        nextCart = nextCart.map((c) =>
          c.claimedUnlock ? { ...c, claimedUnlock: false } : c
        );
        const needed = Math.max(1, UNLOCK_THRESHOLD - summary.qualifyingSubtotal);
        showToast(`Reward locked again. Add ${formatINR(needed)} to bring it back.`);
      }
    }

    set({ cart: nextCart });
  },

  claimUnlockReward: (itemId) => {
    const { cart, menu, showToast } = get();
    const summary = calculateCartPricing(cart, menu);
    if (!summary.isUnlocked) {
      showToast(`Add ${formatINR(summary.amountToUnlock)} more to unlock special prices.`);
      return;
    }
    const target = menu.find((m) => m.id === itemId);
    if (!target || !target.unlock || target.status === 'soldout' || target.stock <= 0) {
      return;
    }

    // Clear any prior claimedUnlock (only one reward may be claimed)
    const stripped = cart.map((c) => ({ ...c, claimedUnlock: false }));
    const existing = stripped.find((c) => c.itemId === itemId);

    const nextCart = existing
      ? stripped.map((c) =>
          c.itemId === itemId ? { ...c, claimedUnlock: true } : c
        )
      : [...stripped, { itemId, qty: 1, upgrades: {}, claimedUnlock: true }];

    set({ cart: nextCart, lastAddedId: itemId });
    if (stampTimerId !== null) window.clearTimeout(stampTimerId);
    stampTimerId = window.setTimeout(() => set({ lastAddedId: null }), 550);
  },

  placeOrder: () => {
    const { cart, menu, showToast } = get();
    if (cart.length === 0) return;

    const nextMenu = menu.map((item) => {
      const line = cart.find((c) => c.itemId === item.id);
      if (!line) return item;
      const remaining = Math.max(0, item.stock - line.qty);
      return {
        ...item,
        stock: remaining,
        status: remaining === 0 ? ('soldout' as const) : item.status,
      };
    });

    set({
      menu: nextMenu,
      orderStatus: 'ordered',
    });
    showToast('Order sent to the Servox kitchen pass!');
  },

  requestFinalBill: () => {
    const { orderStatus, cart } = get();
    if (cart.length === 0) {
      get().showToast('Add a dish to your plate before requesting the bill.');
      return;
    }
    if (orderStatus === 'browsing') {
      get().placeOrder();
    }
    set({
      orderStatus: 'bill_requested',
      isBillOpen: true,
    });
  },

  setVoiceState: (voiceState) => set({ voiceState }),
  setVoiceAmplitude: (voiceAmplitude) => set({ voiceAmplitude }),
  setUserTranscript: (userTranscript) => set({ userTranscript }),

  streamAgentReply: (fullText, chip = null) => {
    clearVoiceTimers();
    const words = fullText.trim().split(/\s+/);
    set({
      voiceState: 'speaking',
      agentReplyFull: fullText,
      agentReplyVisibleWords: 1,
      contextualChip: chip,
    });

    let count = 1;
    streamTimerId = window.setInterval(() => {
      count += 1;
      if (count >= words.length) {
        clearVoiceTimers();
        set({
          agentReplyVisibleWords: words.length,
          voiceState: 'idle',
          voiceAmplitude: 0.15,
        });
      } else {
        set({
          agentReplyVisibleWords: count,
          voiceAmplitude: 0.45 + Math.sin(count * 0.9) * 0.3,
        });
      }
    }, 68);
  },

  processVoiceTranscript: (transcript, speakOut = false) => {
    const clean = transcript.trim();
    if (!clean) return;

    clearVoiceTimers();
    const { menu, cart, language, addItem, decrementItem, toggleUpgrade, streamAgentReply } =
      get();

    const matched = matchVoiceIntent(clean, menu);
    const activeLocale: ResolvedLocale =
      language === 'auto' ? matched.detectedLocale : language;

    set({
      detectedLocale: activeLocale,
      userTranscript: clean,
      voiceState: 'thinking',
      contextualChip: null,
    });

    thinkTimerId = window.setTimeout(() => {
      let reply = t('fallbackReply', activeLocale);
      let chip: ContextualChip | null = null;

      switch (matched.intent) {
        case 'whatsGood': {
          const socialItem =
            menu.find((m) => (m.tablesThisHour ?? 0) > 0 && m.status !== 'soldout') ??
            menu.find((m) => m.featured === 'legend')!;
          const lowStockItem =
            menu.find((m) => m.stock > 0 && m.stock < 5 && m.status !== 'soldout') ??
            menu[0];

          reply = t('whatsGoodReply', activeLocale, {
            tables: socialItem.tablesThisHour ?? 4,
            dish: socialItem.name,
            lowDish: lowStockItem.name,
            stock: lowStockItem.stock,
          });
          chip = {
            label: `Add ${lowStockItem.name}`,
            itemId: lowStockItem.id,
          };
          break;
        }

        case 'addSpecial': {
          const special = menu.find((m) => m.featured === 'special') ?? menu[0];
          const res = addItem(special.id);
          if (res.ok) {
            const updated = get().menu.find((m) => m.id === special.id)!;
            const inCart = get().cart.find((c) => c.itemId === special.id)?.qty ?? 1;
            reply = t('addSpecialReply', activeLocale, {
              dish: special.name,
              stock: Math.max(0, updated.stock - inCart),
            });
          } else {
            reply = t('soldOutReply', activeLocale, { dish: special.name });
          }
          break;
        }

        case 'makeDavara': {
          const coffeeOrChai = cart.find(
            (c) => c.itemId === 'filter-coffee' || c.itemId === 'masala-chai'
          );
          if (coffeeOrChai) {
            if (!coffeeOrChai.upgrades.davara) {
              toggleUpgrade(coffeeOrChai.itemId, 'davara');
            }
            const itemName =
              menu.find((m) => m.id === coffeeOrChai.itemId)?.name ?? 'Filter Coffee';
            reply = t('davaraAppliedReply', activeLocale, { dish: itemName });
          } else {
            addItem('filter-coffee', { davara: true });
            reply = t('davaraOfferReply', activeLocale);
          }
          break;
        }

        case 'sendFinalBill': {
          if (get().cart.length === 0) {
            addItem('filter-coffee');
          }
          get().requestFinalBill();
          reply = t('sendFinalBillReply', activeLocale);
          break;
        }

        case 'showBill': {
          const summary = calculateCartPricing(get().cart, get().menu);
          set({ isBillOpen: true });
          reply = t('showBillReply', activeLocale, {
            total: formatINR(summary.grandTotal),
          });
          break;
        }

        case 'filterVeg': {
          set({ vegOnly: true, isMenuOpen: true });
          reply = t('filterVegReply', activeLocale);
          break;
        }

        case 'filterUnder99': {
          set({ activeCategory: 'Dishes Under ₹99', isMenuOpen: true });
          reply = 'Opened Dishes Under ₹99—plenty of chai, filter coffee, dosas, chaats and snacks!';
          break;
        }

        case 'openMenu': {
          set({ isMenuOpen: true });
          reply = t('openMenuReply', activeLocale);
          break;
        }

        case 'removeItem': {
          const target = menu.find((m) => m.id === matched.matchedItemId);
          if (target) {
            decrementItem(target.id);
            reply = t('removeItemReply', activeLocale, { dish: target.name });
          }
          break;
        }

        case 'addItemByName': {
          const target = menu.find((m) => m.id === matched.matchedItemId);
          if (target) {
            const res = addItem(target.id);
            if (res.ok) {
              reply = t('addItemReply', activeLocale, { dish: target.name });
            } else {
              reply = t('soldOutReply', activeLocale, { dish: target.name });
            }
          }
          break;
        }

        case 'greet': {
          reply = t('greeting', activeLocale);
          break;
        }

        case 'fallback':
        default: {
          reply = t('fallbackReply', activeLocale);
          break;
        }
      }

      if (speakOut) {
        speakReply(reply, activeLocale);
      }
      streamAgentReply(reply, chip);
    }, 520);
  },

  jitterSocialProof: () => {
    set((s) => ({
      menu: s.menu.map((item) => {
        if (typeof item.tablesThisHour !== 'number') return item;
        const delta = Math.random() > 0.5 ? 1 : -1;
        const nextVal = Math.min(11, Math.max(2, item.tablesThisHour + delta));
        return { ...item, tablesThisHour: nextVal };
      }),
    }));
  },

  // === DEMO SIMULATOR CONTROLS ===
  pushCartPast280: () => {
    const { cart, addItem, showToast } = get();
    const summary = calculateCartPricing(cart, get().menu);
    if (summary.isUnlocked) {
      showToast('Special Prices already unlocked!');
      return;
    }
    if (!cart.some((c) => c.itemId === 'masala-dosa')) {
      addItem('masala-dosa');
    }
    if (calculateCartPricing(get().cart, get().menu).qualifyingSubtotal < UNLOCK_THRESHOLD) {
      addItem('paneer-tikka-panini');
      addItem('filter-coffee');
    }
    showToast('Plate pushed past ₹280 — Special Prices Unlocked!');
  },

  dropItemLowStock: () => {
    const targetId = 'masala-dosa';
    set((s) => ({
      menu: s.menu.map((m) =>
        m.id === targetId
          ? { ...m, stock: 3, status: 'fresh', readyInMin: 9 }
          : m
      ),
    }));
    get().showToast('Masala Dosa dropped to 3 portions left!');
  },

  otherTableOrders: () => {
    const { menu, cart, flaggedSoldOutIds, showToast } = get();
    // Prefer an item currently in cart so diner can witness live plate alert, else Filter Coffee / Special
    const target =
      menu.find((m) => cart.some((c) => c.itemId === m.id) && m.stock > 0) ??
      menu.find((m) => m.stock > 0 && m.status !== 'soldout');
    if (!target) return;

    const nextStock = Math.max(0, target.stock - 1);
    const inCartLine = cart.find((c) => c.itemId === target.id);
    const nextMenu = menu.map((m) =>
      m.id === target.id
        ? {
            ...m,
            stock: nextStock,
            status: nextStock === 0 ? ('soldout' as const) : m.status,
          }
        : m
    );

    if (inCartLine && nextStock < inCartLine.qty) {
      set({
        menu: nextMenu,
        flaggedSoldOutIds: Array.from(new Set([...flaggedSoldOutIds, target.id])),
      });
      showToast(`Table 07 took the last ${target.name} — flagged on your plate!`);
    } else {
      set({ menu: nextMenu });
      showToast(`Table 07 ordered ${target.name} (${nextStock} left).`);
    }
  },

  sellOutItem: () => {
    const target =
      get().menu.find((m) => m.id === 'pesto-penne-bowl' && m.status !== 'soldout') ??
      get().menu.find((m) => m.status !== 'soldout' && !m.featured);
    if (!target) return;
    set((s) => ({
      menu: s.menu.map((m) =>
        m.id === target.id ? { ...m, stock: 0, status: 'soldout' } : m
      ),
    }));
    get().showToast(`${target.name} marked SOLD OUT FOR TODAY.`);
  },

  fillCart4Plus: () => {
    const { addItem, showToast } = get();
    addItem('tandoori-paneer-pizza');
    addItem('masala-dosa');
    addItem('filter-coffee');
    addItem('irani-bun-maska');
    showToast('Added 4 dishes — Sharing Platter nudge is live on your slips!');
  },

  previewFinalBill: () => {
    const { cart, addItem } = get();
    if (cart.length === 0) {
      addItem('tandoori-paneer-pizza');
      addItem('filter-coffee');
    }
    get().requestFinalBill();
  },

  resetDemo: () => {
    clearVoiceTimers();
    const resolved = 'en';
    const greeting = t('greeting', resolved);
    set({
      menu: INITIAL_MENU.map((m) => ({ ...m })),
      cart: [],
      language: 'auto',
      detectedLocale: resolved,
      voiceState: 'idle',
      voiceAmplitude: 0.15,
      userTranscript: '',
      agentReplyFull: greeting,
      agentReplyVisibleWords: greeting.split(/\s+/).length,
      contextualChip: null,
      isMenuOpen: false,
      isBillOpen: false,
      activeCategory: 'All',
      vegOnly: false,
      availableOnly: false,
      searchQuery: '',
      orderStatus: 'browsing',
      toastMessage: null,
      lastAddedId: null,
      flaggedSoldOutIds: [],
    });
  },
}));
