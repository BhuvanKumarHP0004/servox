import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import clsx from 'clsx';
import { t } from '../../data/i18n';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { calculateCartPricing, getLineUpgradeNudge } from '../../lib/pricing';
import { useStore } from '../../store/useStore';
import { VegDot } from '../ui/CustomMarks';
import { DishImage } from '../ui/DishImage';

/**
 * Collision-free floating Polaroid order slip slots framing the centerpiece orb:
 * - Slots 0 & 1 flank the orb at mid-height (left-mid & right-mid)
 * - Slots 2 & 3 rest neatly in the lower corners above the dock
 * - On wide viewports (lg+), they float outward into the linen margins
 */
const SLOT_CLASSES = [
  'left-1 top-[214px] sm:left-2 sm:top-[240px] lg:-left-40 lg:top-[22%]',
  'right-1 top-[218px] sm:right-2 sm:top-[246px] lg:-right-40 lg:top-[24%]',
  'left-1.5 bottom-[74px] sm:left-2 sm:bottom-[88px] lg:-left-36 lg:bottom-[135px]',
  'right-1.5 bottom-[76px] sm:right-2 sm:bottom-[90px] lg:-right-36 lg:bottom-[130px]',
] as const;

const SLOT_TILTS = [-2.4, 2.2, 1.8, -2.1] as const;

export function PolaroidSlips() {
  const cart = useStore((s) => s.cart);
  const menu = useStore((s) => s.menu);
  const detectedLocale = useStore((s) => s.detectedLocale);
  const flaggedSoldOutIds = useStore((s) => s.flaggedSoldOutIds);
  const addItem = useStore((s) => s.addItem);
  const decrementItem = useStore((s) => s.decrementItem);
  const toggleUpgrade = useStore((s) => s.toggleUpgrade);
  const setBillOpen = useStore((s) => s.setBillOpen);
  const reduced = useReducedMotion();

  const summary = calculateCartPricing(cart, menu);
  const visibleLines = summary.lines.slice(0, 4);
  const overflowCount = Math.max(0, summary.lines.length - 4);

  if (visibleLines.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <AnimatePresence>
        {visibleLines.map((priced, idx) => {
          const { item, line } = priced;
          const nudge = getLineUpgradeNudge(line, summary.totalItemsCount);
          const tilt = SLOT_TILTS[idx % SLOT_TILTS.length];
          const isFlagged = flaggedSoldOutIds.includes(item.id);

          return (
            <motion.div
              key={item.id}
              initial={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: -18, scale: 0.9, rotate: tilt * 1.4 }
              }
              animate={{ opacity: 1, y: 0, scale: 1, rotate: tilt }}
              exit={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: 20, scale: 0.85, rotate: tilt - 6 }
              }
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className={clsx(
                'tactile-slip tactile-slip-grain paper-curl-corner pointer-events-auto absolute w-[114px] sm:w-[148px] rounded-xl border border-brass/50 p-1.5 sm:p-2 shadow-slip',
                SLOT_CLASSES[idx]
              )}
            >
              <div className="flex items-start gap-1.5">
                <DishImage
                  imageKey={item.imageKey}
                  name={item.name}
                  sizeClass="w-11 h-11 sm:w-12 sm:h-12"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <VegDot veg={item.veg} size={11} />
                    <span className="font-display-serif truncate text-[11px] sm:text-[12px] font-semibold text-ink">
                      {item.name}
                    </span>
                  </div>

                  {/* Stepper */}
                  <div className="mt-1 flex items-center justify-between">
                    <div className="inline-flex items-center gap-0.5 rounded-full border border-brass/60 bg-linen px-1 py-0.5 text-[11px] font-bold text-ink tabular-nums">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name}`}
                        onClick={() => decrementItem(item.id)}
                        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full hover:bg-slip"
                      >
                        <Minus className="h-2.5 w-2.5" />
                      </button>
                      <span className="px-1">{line.qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name}`}
                        onClick={() => addItem(item.id)}
                        disabled={line.qty >= item.stock}
                        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full hover:bg-slip disabled:opacity-40"
                      >
                        <Plus className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {isFlagged && (
                <p className="mt-1 rounded bg-gold/40 px-1.5 py-0.5 text-[9px] font-bold text-ink">
                  Last portion taken!
                </p>
              )}

              {/* Engine 6: Inline craft upgrade micro-pill (one nudge at a time) */}
              {nudge && (
                <button
                  type="button"
                  onClick={() => toggleUpgrade(item.id, nudge.type)}
                  className={clsx(
                    'mt-1.5 w-full cursor-pointer rounded-md border px-1.5 py-1 text-left text-[10px] font-semibold leading-tight transition-colors',
                    nudge.applied
                      ? 'border-sage bg-sage/15 text-sage'
                      : 'border-brass/70 bg-linen text-ink hover:bg-gold/25'
                  )}
                >
                  {nudge.applied ? nudge.appliedLabel : nudge.label}
                </button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Overflow pill when >4 dishes in cart */}
      {overflowCount > 0 && (
        <button
          type="button"
          onClick={() => setBillOpen(true)}
          className="tactile-slip pointer-events-auto absolute bottom-[92px] left-1/2 -translate-x-1/2 cursor-pointer rounded-full border border-brass bg-slip px-3 py-1 text-[11px] font-bold text-ink shadow-slip tabular-nums"
        >
          {t('moreInPlate', detectedLocale, { n: overflowCount })}
        </button>
      )}
    </div>
  );
}
