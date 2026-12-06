import { AnimatePresence, PanInfo, motion, useDragControls } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Dish } from '../../data/menu';
import { useServox } from '../../store/useServox';
import { CloseIcon } from '../common/Icons';
import { CategoryRibbon } from './CategoryRibbon';
import { DishCard } from './DishCard';

interface MenuDrawerProps {
  onSimilarViaVoice: (dish: Dish) => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}

export function MenuDrawer({ onSimilarViaVoice, returnFocusRef }: MenuDrawerProps) {
  const { state, dispatch } = useServox();
  const drawerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();

  const closeDrawer = useCallback(() => {
    dispatch({ type: 'SET_DRAWER_OPEN', open: false });
    window.setTimeout(() => {
      returnFocusRef.current?.focus();
    }, 60);
  }, [dispatch, returnFocusRef]);

  // Body scroll lock & Escape / Focus trap when drawer is open
  useEffect(() => {
    if (!state.drawerOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer();
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [closeDrawer, state.drawerOpen]);

  // Scroll drawer to top when "Available Now" is triggered by voice
  useEffect(() => {
    if (state.highlightReady && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [state.highlightReady]);

  const filteredDishes = useMemo(() => {
    return state.menuItems.filter((dish) => {
      if (state.activeCategory !== 'All' && dish.category !== state.activeCategory) {
        return false;
      }
      if (state.availableOnly && dish.availability.status === 'soldout') {
        return false;
      }
      for (const vf of state.voiceFilter) {
        const lower = vf.toLowerCase();
        if (lower === 'veg only' && !dish.veg) return false;
        if (lower === 'spicy' && dish.heat < 2 && !dish.tags.includes('spicy')) return false;
        if (lower === 'less oil' && !dish.tags.includes('less oil')) return false;
      }
      return true;
    });
  }, [state.activeCategory, state.availableOnly, state.menuItems, state.voiceFilter]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 520) {
      closeDrawer();
    }
  };

  const handleAdd = useCallback(
    (id: string) => dispatch({ type: 'UPDATE_CART', dishId: id, delta: 1 }),
    [dispatch]
  );
  const handleIncrement = useCallback(
    (id: string) => dispatch({ type: 'UPDATE_CART', dishId: id, delta: 1 }),
    [dispatch]
  );
  const handleDecrement = useCallback(
    (id: string) => dispatch({ type: 'UPDATE_CART', dishId: id, delta: -1 }),
    [dispatch]
  );

  return (
    <AnimatePresence>
      {state.drawerOpen && (
        <motion.div
          key="menu-drawer-root"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.18 } }}
          className="fixed inset-0 z-40 flex items-end justify-center"
        >
          {/* Warm translucent ink scrim (no heavy blur, not pure black) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.15 } }}
            onClick={closeDrawer}
            className="absolute inset-0 bg-ink/35"
            aria-hidden="true"
          />

          {/* 92dvh Tactile Paper Bottom Sheet — drag scoped to handle so clicks/scrolls never stall */}
          <motion.section
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Browse Visual Menu"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%', transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.35 }}
            onDragEnd={handleDragEnd}
            className="relative z-10 w-full max-w-[480px] h-[92dvh] flex flex-col bg-diner-paper shadow-paper-lifted overflow-hidden rounded-t-[26px]"
          >
            {/* Deckle / torn paper top edge visual strip */}
            <div
              aria-hidden="true"
              className="h-3 w-full bg-diner-paper-raised deckle-top border-b border-brass/20 shrink-0"
            />

            {/* Brass pull handle + Title bar (drag handle scoped here) */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="px-4 pt-1 pb-2 flex items-center justify-between shrink-0 touch-none cursor-grab active:cursor-grabbing"
            >
              <div className="w-10" />
              <div className="flex flex-col items-center gap-1">
                <span className="w-11 h-1.5 rounded-full bg-brass/55" />
                <h2 className="fraunces-display text-xl font-semibold text-ink">
                  Tasting Journal
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close visual menu"
                onClick={closeDrawer}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-ink/75 hover:text-ink"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Sticky Category Ribbon & Available Now Toggle */}
            <CategoryRibbon
              activeCategory={state.activeCategory}
              availableOnly={state.availableOnly}
              voiceFilter={state.voiceFilter}
              onSelectCategory={(cat) =>
                dispatch({ type: 'SET_CATEGORY', category: cat })
              }
              onToggleAvailable={() => dispatch({ type: 'TOGGLE_AVAILABLE_ONLY' })}
              onRemoveVoiceFilter={(tag) =>
                dispatch({ type: 'REMOVE_VOICE_FILTER', tag })
              }
            />

            {/* Staggered 2-Column Editorial Dish Grid */}
            <div
              ref={scrollContainerRef}
              className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-3.5 pt-14 pb-28"
            >
              {filteredDishes.length === 0 ? (
                <div className="py-12 px-6 text-center bg-diner-paper-raised border border-brass/30 paper-cut-a shadow-paper mx-2">
                  <svg
                    viewBox="0 0 100 70"
                    className="w-20 h-14 mx-auto mb-3 text-brass"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    aria-hidden="true"
                  >
                    <ellipse cx="50" cy="40" rx="34" ry="18" />
                    <ellipse cx="50" cy="40" rx="22" ry="10" strokeDasharray="3 3" />
                    <path d="M36 24c0-5 5-8 5-13M50 21c0-5 5-8 5-13M64 24c0-5 5-8 5-13" strokeLinecap="round" />
                  </svg>
                  <p className="font-serif italic text-lg text-ink">
                    Nothing here yet. Try asking me by voice!
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'SET_CATEGORY', category: 'All' });
                      dispatch({ type: 'TOGGLE_AVAILABLE_ONLY', value: false });
                      dispatch({ type: 'CLEAR_VOICE_FILTERS' });
                    }}
                    className="mt-4 min-h-[40px] px-4 py-1.5 rounded-full bg-diner-diner-saffron text-diner-paper text-xs font-semibold"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-16 items-start">
                  {filteredDishes.map((dish, idx) => (
                    <DishCard
                      key={dish.id}
                      dish={dish}
                      index={idx}
                      qty={state.cart[dish.id] ?? 0}
                      highlighted={state.highlightedDishId === dish.id}
                      highlightReady={state.highlightReady}
                      onAdd={handleAdd}
                      onIncrement={handleIncrement}
                      onDecrement={handleDecrement}
                      onSimilarViaVoice={onSimilarViaVoice}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
