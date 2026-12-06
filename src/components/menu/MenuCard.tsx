import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import clsx from 'clsx';
import { MenuItem } from '../../data/menu';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { formatINR } from '../../lib/format';
import { useStore } from '../../store/useStore';
import { EngravedStarEmblem, VegDot } from '../ui/CustomMarks';
import { DishImage } from '../ui/DishImage';

interface MenuCardProps {
  item: MenuItem;
  index: number;
  pairedItem?: MenuItem;
}

export function MenuCard({ item, index, pairedItem }: MenuCardProps) {
  const cart = useStore((s) => s.cart);
  const addItem = useStore((s) => s.addItem);
  const decrementItem = useStore((s) => s.decrementItem);
  const reduced = useReducedMotion();

  const qty = cart.find((c) => c.itemId === item.id)?.qty ?? 0;
  const isSoldOut = item.status === 'soldout' || item.stock <= 0;
  const isLowStock = !isSoldOut && item.stock < 5;
  const isFresh = !isSoldOut && item.status === 'fresh';
  const isBestseller = !isSoldOut && Boolean(item.tags?.includes('Bestseller'));
  const isChefSpecial =
    !isSoldOut && (item.featured === 'special' || Boolean(item.tags?.includes("Chef's Fresh Batch")));

  const photoOnRight = index % 2 === 1;
  const tiltDeg = index % 2 === 0 ? -1.1 : 0.8;

  return (
    <motion.article
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, rotate: tiltDeg }}
      animate={
        reduced || isSoldOut
          ? { opacity: 1, y: 0, rotate: tiltDeg }
          : isLowStock || isChefSpecial
            ? {
                opacity: 1,
                y: 0,
                rotate: tiltDeg,
                borderColor: ['#F5A623', '#C85A32', '#F5A623'],
              }
            : isBestseller
              ? {
                  opacity: 1,
                  y: 0,
                  rotate: tiltDeg,
                  borderColor: ['#B8893B', '#F5A623', '#B8893B'],
                }
              : { opacity: 1, y: 0, rotate: tiltDeg }
      }
      transition={
        isLowStock || isChefSpecial || isBestseller
          ? {
              y: { delay: Math.min(index * 0.04, 0.36), type: 'spring', stiffness: 280, damping: 24 },
              opacity: { duration: 0.25 },
              borderColor: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' },
            }
          : reduced
            ? { duration: 0.18 }
            : {
                delay: Math.min(index * 0.04, 0.36),
                type: 'spring',
                stiffness: 280,
                damping: 24,
              }
      }
      className={clsx(
        'tactile-slip tactile-slip-grain paper-curl-corner relative overflow-visible rounded-xl p-3.5 shadow-slip',
        isLowStock || isChefSpecial
          ? 'border-2 border-gold bg-[#FFFBF2]'
          : isBestseller
            ? 'border-2 border-brass bg-[#FFFDF6]'
            : 'border border-brass/45',
        index % 2 === 1 && 'md:mt-5'
      )}
    >
      {/* Large hero dish photo — visibly bigger than the compact description */}
      <div
        className={clsx(
          'absolute -top-5 z-10',
          photoOnRight ? '-right-4' : '-left-4'
        )}
      >
        <DishImage
          imageKey={item.imageKey}
          name={item.name}
          sizeClass="w-[106px] h-[106px] sm:w-[118px] sm:h-[118px] border-[2.5px] shadow-slip-lifted"
          desaturated={isSoldOut}
        />
      </div>

      {/* High-attention flickering Bestseller / Chef's Special / Social Proof seals */}
      <div
        className={clsx(
          'mb-1.5 flex flex-wrap items-center gap-1.5',
          photoOnRight ? 'pr-[94px] sm:pr-[106px]' : 'pl-[94px] sm:pl-[106px]'
        )}
      >
        {isChefSpecial && (
          <motion.span
            animate={
              reduced
                ? undefined
                : { opacity: [1, 0.36, 1, 0.5, 1], scale: [1, 1.06, 0.99, 1.04, 1] }
            }
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex items-center gap-1 rounded-full border border-ink/25 bg-gold px-2.5 py-0.5 text-[10px] font-extrabold text-ink shadow-sm -rotate-[1deg]"
          >
            <span aria-hidden="true" className="text-clay">✦</span>
            <span>{item.featured === 'special' ? "Chef's Special" : "Chef's Fresh Batch"}</span>
          </motion.span>
        )}

        {isBestseller && (
          <motion.span
            animate={
              reduced
                ? undefined
                : { opacity: [1, 0.4, 1, 0.55, 1], scale: [1, 1.06, 1, 1.04, 1] }
            }
            transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex items-center gap-1 rounded-full border border-brass bg-gold/40 px-2.5 py-0.5 text-[10px] font-extrabold text-ink shadow-sm -rotate-[1deg]"
          >
            <motion.span
              animate={reduced ? undefined : { rotate: [0, 15, -10, 0], scale: [1, 1.2, 1] }}
              transition={{ duration: 1.35, repeat: Infinity }}
              className="inline-flex"
            >
              <EngravedStarEmblem size={14} />
            </motion.span>
            <span>Bestseller</span>
          </motion.span>
        )}

        {typeof item.tablesThisHour === 'number' && !isSoldOut && (
          <span className="inline-flex items-center gap-1 rounded-full border border-brass/70 bg-slip px-2 py-0.5 text-[10px] font-bold text-ink shadow-sm tabular-nums -rotate-[0.8deg]">
            <EngravedStarEmblem size={13} />
            <span>Ordered by {item.tablesThisHour} tables this hour</span>
          </span>
        )}
      </div>

      {/* Angled ink stamp when SOLD OUT FOR TODAY */}
      {isSoldOut && (
        <div
          aria-label="Sold out for today"
          className="pointer-events-none absolute right-5 top-1/2 z-20 -translate-y-1/2 -rotate-[11deg] rounded border-2 border-ink/80 bg-slip/95 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-widest text-ink shadow-sm"
        >
          SOLD OUT FOR TODAY
        </div>
      )}

      <div className={clsx(photoOnRight ? 'pr-[96px] sm:pr-[108px]' : 'pl-[96px] sm:pl-[108px]')}>
        {/* Dish name + dotted leader + ₹ price */}
        <div className="flex items-baseline gap-1.5">
          <h3 className="font-display-serif text-[16px] font-semibold leading-snug text-ink">
            {item.name}
          </h3>
          <span
            aria-hidden="true"
            className="min-w-[12px] flex-1 border-b border-dotted border-brass/70"
          />
          <div className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
            {item.anchorPrice && (
              <span className="text-[12px] line-through text-ink/45">
                {formatINR(item.anchorPrice)}
              </span>
            )}
            <span className="text-[15px] font-bold text-ink">
              {formatINR(item.price)}
            </span>
          </div>
        </div>

        <p className="mt-1 text-[11.5px] leading-snug text-ink/70 line-clamp-2">
          {item.description}
        </p>

        {/* Dietary dot + rating + prominent flickering Fast moving dish pill */}
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-ink/80 tabular-nums">
            <VegDot veg={item.veg} size={13} />
            <span className="text-brass font-bold">★ {item.rating.toFixed(1)}</span>
          </span>

          {isLowStock ? (
            <motion.span
              animate={
                reduced
                  ? undefined
                  : {
                      opacity: [1, 0.34, 1, 0.48, 1],
                      scale: [1, 1.06, 0.98, 1.05, 1],
                    }
              }
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/30 bg-gold px-2.5 py-0.5 font-extrabold text-ink shadow-sm tabular-nums"
            >
              <motion.span
                aria-hidden="true"
                animate={
                  reduced
                    ? undefined
                    : { scale: [1, 1.5, 1], backgroundColor: ['#C85A32', '#231712', '#C85A32'] }
                }
                transition={{ duration: 0.75, repeat: Infinity }}
                className="h-2 w-2 rounded-full bg-clay"
              />
              Fast moving dish: only {item.stock} left!
            </motion.span>
          ) : isFresh ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-sage/35 bg-sage/10 px-2 py-0.5 font-semibold text-sage tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-sage" aria-hidden="true" />
              Fresh Batch • Ready in {item.readyInMin ?? 10}m
            </span>
          ) : null}
        </div>
      </div>

      {/* Engine 4: Algorithmic tags & clickable Frequently Bought Together pairing */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {item.tags
            ?.filter((t) => t !== 'Bestseller' && t !== "Chef's Fresh Batch")
            .map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-brass/50 bg-linen px-2 py-0.5 text-[10px] font-semibold text-ink/80 tabular-nums"
              >
                {tag}
              </span>
            ))}

          {pairedItem && item.pairPct && !isSoldOut && pairedItem.status !== 'soldout' && (
            <button
              type="button"
              onClick={() => addItem(pairedItem.id)}
              className="cursor-pointer rounded-full border border-sage/50 bg-sage/10 px-2.5 py-1 text-[10px] font-semibold text-sage tabular-nums transition-colors hover:bg-sage/20"
            >
              {item.pairPct}% pair with {pairedItem.name} +
            </button>
          )}
        </div>

        {/* + Add / Stepper */}
        {qty > 0 ? (
          <div className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-brass bg-linen px-2 py-1 text-[13px] font-bold text-ink tabular-nums">
            <button
              type="button"
              aria-label={`Decrease ${item.name}`}
              onClick={() => decrementItem(item.id)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full hover:bg-slip"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[16px] text-center">{qty}</span>
            <button
              type="button"
              aria-label={`Increase ${item.name}`}
              onClick={() => addItem(item.id)}
              disabled={qty >= item.stock}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full hover:bg-slip disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={isSoldOut}
            onClick={() => addItem(item.id)}
            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-full bg-clay px-4 py-1.5 text-[16px] font-semibold text-slip shadow-sm transition-transform active:scale-95 disabled:cursor-not-allowed disabled:bg-ink/20 disabled:text-ink/50"
          >
            + Add
          </button>
        )}
      </div>
    </motion.article>
  );
}
