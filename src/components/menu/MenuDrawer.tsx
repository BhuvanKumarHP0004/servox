import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useRef } from 'react';
import clsx from 'clsx';
import { CATEGORIES, MenuFilterCategory } from '../../data/menu';
import { useDialogA11y } from '../../hooks/useDialogA11y';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useStore } from '../../store/useStore';
import { HandUnderline, VegDot } from '../ui/CustomMarks';
import { VoiceMedallion } from '../voice/VoiceMedallion';
import { MenuCard } from './MenuCard';

const CATEGORY_TABS: ReadonlyArray<MenuFilterCategory> = [
  'All',
  'Dishes Under ₹99',
  ...CATEGORIES,
];

export function MenuDrawer() {
  const isMenuOpen = useStore((s) => s.isMenuOpen);
  const setMenuOpen = useStore((s) => s.setMenuOpen);
  const menu = useStore((s) => s.menu);
  const activeCategory = useStore((s) => s.activeCategory);
  const setActiveCategory = useStore((s) => s.setActiveCategory);
  const vegOnly = useStore((s) => s.vegOnly);
  const toggleVegOnly = useStore((s) => s.toggleVegOnly);
  const availableOnly = useStore((s) => s.availableOnly);
  const toggleAvailableOnly = useStore((s) => s.toggleAvailableOnly);
  const searchQuery = useStore((s) => s.searchQuery);
  const setSearchQuery = useStore((s) => s.setSearchQuery);
  const reduced = useReducedMotion();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogA11y(isMenuOpen, dialogRef, () => setMenuOpen(false));

  const menuById = new Map(menu.map((m) => [m.id, m]));

  const filtered = menu.filter((item) => {
    if (activeCategory === 'Dishes Under ₹99') {
      if (item.price > 99) return false;
    } else if (activeCategory !== 'All' && item.category !== activeCategory) {
      return false;
    }
    if (vegOnly && !item.veg) return false;
    if (availableOnly && (item.status === 'soldout' || item.stock <= 0)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <AnimatePresence>
      {isMenuOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center">
          {/* Paper scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 bg-ink/35"
          />

          {/* Spring-physics drawer with torn paper top edge */}
          <motion.section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Browse Visual Menu"
            initial={reduced ? { opacity: 0 } : { y: '100%' }}
            animate={reduced ? { opacity: 1 } : { y: 0 }}
            exit={reduced ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            drag={reduced ? false : 'y'}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.35 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 420) {
                setMenuOpen(false);
              }
            }}
            className="torn-top-edge relative z-40 flex h-[92dvh] w-full max-w-[880px] flex-col bg-linen pt-4 shadow-slip-lifted"
          >
            {/* Deckle / torn linen paper top edge */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 16"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -top-[14px] left-0 h-[15px] w-full"
            >
              <path
                d="M0,11 Q14,3 28,9 T56,7 T84,11 T112,5 T140,10 T168,6 T196,11 T224,5 T252,10 T280,6 T308,11 T336,5 T364,10 T392,7 L400,9 L400,16 L0,16 Z"
                fill="#F6F1E9"
              />
            </svg>
            {/* Drag handle + header */}
            <div className="flex shrink-0 items-center justify-between px-4 pb-2">
              <div className="flex items-center gap-2">
                <div
                  aria-hidden="true"
                  className="mx-auto h-1.5 w-10 rounded-full bg-brass/60"
                />
                <h2 className="font-display-serif text-[20px] font-semibold text-ink">
                  Tasting Ledger
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close visual menu"
                className="tactile-slip flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-brass/70 text-ink hover:bg-slip"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sticky category ribbon + toggles + hand-lettered search line */}
            <div className="sticky top-0 z-20 shrink-0 border-b border-brass/30 bg-linen px-4 pb-3 pt-1">
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1.5">
                {CATEGORY_TABS.map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={clsx(
                        'relative shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 transition-colors',
                        active
                          ? 'bg-clay text-[16px] font-semibold text-slip shadow-sm'
                          : 'border border-brass/70 bg-slip text-[13px] font-semibold text-ink hover:bg-gold/20'
                      )}
                    >
                      <span>{cat}</span>
                      {active && (
                        <span className="mt-0.5 block">
                          <HandUnderline />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={vegOnly}
                    onClick={toggleVegOnly}
                    className={clsx(
                      'inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors',
                      vegOnly
                        ? 'border-sage bg-sage text-slip'
                        : 'border-brass/70 bg-slip text-ink'
                    )}
                  >
                    <VegDot veg size={13} />
                    <span>Pure Veg</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={availableOnly}
                    onClick={toggleAvailableOnly}
                    className={clsx(
                      'inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors',
                      availableOnly
                        ? 'border-ink bg-gold text-ink'
                        : 'border-brass/70 bg-slip text-ink'
                    )}
                  >
                    <span>Available Now</span>
                  </button>
                </div>

                {/* Hand-lettered ledger search line */}
                <label className="relative flex min-w-[160px] flex-1 max-w-[230px] items-center border-b border-dashed border-brass pb-1">
                  <Search className="mr-1.5 h-3.5 w-3.5 text-brass" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find a dish…"
                    aria-label="Search menu dishes"
                    className="w-full bg-transparent font-display-serif italic text-[13px] text-ink placeholder:text-ink/50 focus:outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Editorial dish card list */}
            <div className="flex-1 overflow-y-auto px-5 pb-28 pt-5">
              {filtered.length === 0 ? (
                <div className="tactile-slip mx-auto mt-8 max-w-sm rounded-xl border border-brass/50 p-6 text-center">
                  <p className="font-display-serif italic text-[17px] text-ink">
                    No dishes match those filters on the ledger.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('All');
                      setSearchQuery('');
                      if (vegOnly) toggleVegOnly();
                      if (availableOnly) toggleAvailableOnly();
                    }}
                    className="mt-3 inline-flex min-h-[40px] cursor-pointer items-center rounded-full border border-brass bg-linen px-4 py-1.5 text-[13px] font-semibold text-ink"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-x-7 md:gap-y-6">
                  {filtered.map((item, idx) => (
                    <MenuCard
                      key={item.id}
                      item={item}
                      index={idx}
                      pairedItem={
                        item.pairsWithId ? menuById.get(item.pairsWithId) : undefined
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Docked brass voice medallion (shared layoutId="voice-orb") */}
            <VoiceMedallion />
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}
