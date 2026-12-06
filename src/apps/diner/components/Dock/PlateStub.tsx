import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useServox } from '../../store/useServox';

export function PlateStub() {
  const { state, dispatch, cartCount, formattedTotal } = useServox();
  const [isThumping, setIsThumping] = useState(false);

  useEffect(() => {
    if (state.stubBumpTick === 0) return;
    setIsThumping(true);
    const id = window.setTimeout(() => setIsThumping(false), 220);
    return () => window.clearTimeout(id);
  }, [state.stubBumpTick]);

  return (
    <motion.button
      type="button"
      onClick={() =>
        dispatch({ type: 'SET_PLATE_SHEET_OPEN', open: true, mode: 'plate' })
      }
      animate={
        isThumping
          ? { scale: 1.07, rotate: 2.4 }
          : { scale: 1, rotate: 1.2 }
      }
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 380, damping: 20 }}
      aria-label={
        cartCount > 0
          ? `Your Plate: ${cartCount} items, ${formattedTotal}`
          : 'Your Plate is empty'
      }
      className="pointer-events-auto relative z-30 min-h-[54px] min-w-[126px] pl-4 pr-3 py-2 bg-diner-paper-raised border border-brass/45 shadow-paper ticket-perforated rounded-r-2xl rounded-l-md text-left cursor-pointer"
    >
      {/* Top and bottom notched cutouts */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-1.5 left-3 w-2.5 h-2.5 rounded-full bg-diner-paper border-b border-brass/45"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1.5 left-3 w-2.5 h-2.5 rounded-full bg-diner-paper border-t border-brass/45"
      />

      {/* Dashed ticket divider */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 bottom-2 left-2.5 border-l border-dashed border-brass/45"
      />

      <div className="pl-1 pointer-events-none">
        <div className="font-serif italic font-semibold text-xs leading-tight text-ink">
          Your Plate
        </div>

        <div className="mt-0.5 flex items-center gap-1 font-sans text-[11px] font-semibold text-ink/85 tabular-price whitespace-nowrap">
          {cartCount === 0 ? (
            <span className="text-ink/55 font-medium">Empty</span>
          ) : (
            <>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={cartCount}
                  initial={{ y: -6, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 6, opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="inline-block"
                >
                  {cartCount} {cartCount === 1 ? 'Item' : 'Items'}
                </motion.span>
              </AnimatePresence>
              <span className="text-brass">•</span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={formattedTotal}
                  initial={{ y: -6, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 6, opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="inline-block font-bold text-ink"
                >
                  {formattedTotal}
                </motion.span>
              </AnimatePresence>
            </>
          )}
        </div>
      </div>
    </motion.button>
  );
}
