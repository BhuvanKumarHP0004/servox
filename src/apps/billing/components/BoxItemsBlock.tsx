import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotionPreference } from '../hooks/useReducedMotion';
import { formatINR } from '../lib/format';
import { SPRING_SETTLE } from '../lib/motion';
import type { LineItem } from '../types';

interface BoxItemsBlockProps {
  items: LineItem[];
  maxLines?: number;
}

export function BoxItemsBlock({ items, maxLines = 4 }: BoxItemsBlockProps) {
  const reducedMotion = useReducedMotionPreference();

  const visibleItems = items.slice(0, maxLines);
  const overflowCount = Math.max(0, items.length - maxLines);

  return (
    <div className="flex min-h-[136px] flex-1 flex-col">
      <ul
        aria-label="Bill line items"
        className="divide-y divide-dashed divide-cream-edge"
      >
        <AnimatePresence initial={false}>
          {visibleItems.map((line) => {
            const lineTotal = line.qty * line.unitPrice;
            const modText =
              line.modifiers.length > 0 ? ` (${line.modifiers.join(', ')})` : '';
            const fullTitle = `${line.qty} × ${line.name}${modText} — ${formatINR(lineTotal)}`;

            return (
              <motion.li
                key={line.id}
                layout={!reducedMotion}
                initial={
                  reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={SPRING_SETTLE}
                title={fullTitle}
                className="flex items-center justify-between gap-2 py-1.5 first:pt-0.5 last:pb-0.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span className="min-w-0 truncate text-[14px] font-semibold text-tamarind">
                    <span className="tabular-nums-strict font-extrabold">
                      {line.qty} ×{' '}
                    </span>
                    <span>{line.name}</span>
                  </span>

                  {line.modifiers.length > 0 && (
                    <span className="shrink-0 rounded-full border border-cream-edge bg-alabaster px-2 py-0.5 text-[14px] font-semibold leading-none text-tamarind/80">
                      {line.modifiers[0]}
                    </span>
                  )}
                </div>

                <span className="tabular-nums-strict shrink-0 text-[14px] font-bold text-tamarind">
                  {formatINR(lineTotal)}
                </span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      {overflowCount > 0 && (
        <p className="mt-1 border-t border-dashed border-cream-edge pt-1 text-[14px] font-semibold text-tamarind/70">
          +{overflowCount} more items
        </p>
      )}
    </div>
  );
}
