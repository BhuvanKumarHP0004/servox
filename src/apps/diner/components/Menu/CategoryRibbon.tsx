import { AnimatePresence, motion } from 'framer-motion';
import { CATEGORIES, Category } from '../../data/menu';
import { CloseIcon } from '../common/Icons';

interface CategoryRibbonProps {
  activeCategory: 'All' | Category;
  availableOnly: boolean;
  voiceFilter: string[];
  onSelectCategory: (category: 'All' | Category) => void;
  onToggleAvailable: () => void;
  onRemoveVoiceFilter: (tag: string) => void;
}

export function CategoryRibbon({
  activeCategory,
  availableOnly,
  voiceFilter,
  onSelectCategory,
  onToggleAvailable,
  onRemoveVoiceFilter,
}: CategoryRibbonProps) {
  return (
    <div className="sticky top-0 z-30 bg-diner-paper/95 border-b border-dashed border-brass/35 px-4 pt-2 pb-2.5">
      {/* Category Pills Row */}
      <div
        role="tablist"
        aria-label="Menu categories"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2"
      >
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectCategory(cat)}
              className={`relative shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                active
                  ? 'text-ink'
                  : 'bg-diner-paper-raised text-ink/75 border border-brass/40 hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="categoryActiveHighlight"
                  transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                  className="absolute inset-0 rounded-full bg-turmeric/30 border border-brass"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Available Now toggle + active voice filter chips */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          role="switch"
          aria-checked={availableOnly}
          aria-pressed={availableOnly}
          onClick={onToggleAvailable}
          className={`min-h-[36px] inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold transition-all ${
            availableOnly
              ? 'bg-cardamom/12 border-cardamom/60 text-cardamom shadow-[0_0_12px_rgba(42,123,79,0.22)]'
              : 'bg-diner-paper-raised border-brass/40 text-ink/75'
          }`}
        >
          <span
            className={`relative w-7 h-4 rounded-full border transition-colors flex items-center px-0.5 ${
              availableOnly
                ? 'bg-cardamom border-cardamom'
                : 'bg-sepia/60 border-brass/50'
            }`}
          >
            <motion.span
              layout
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className={`w-3 h-3 rounded-full bg-diner-paper-raised shadow-sm ${
                availableOnly ? 'ml-auto' : 'mr-auto'
              }`}
            />
          </span>
          <span>Available Now</span>
        </button>

        {/* Active removable voice filter chips */}
        <AnimatePresence>
          {voiceFilter.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {voiceFilter.map((tag) => (
                <motion.button
                  key={tag}
                  type="button"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  onClick={() => onRemoveVoiceFilter(tag)}
                  className="min-h-[30px] inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-diner-diner-saffron/12 border border-diner-diner-saffron/45 text-[11px] font-semibold text-ink"
                >
                  <span>{tag}</span>
                  <CloseIcon className="w-3 h-3 text-diner-diner-saffron" />
                </motion.button>
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
