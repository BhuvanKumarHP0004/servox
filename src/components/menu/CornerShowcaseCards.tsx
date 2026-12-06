import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import clsx from 'clsx';
import { t } from '../../data/i18n';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { formatINR } from '../../lib/format';
import { useStore } from '../../store/useStore';
import { CornerBrackets, EngravedStarEmblem, VegDot } from '../ui/CustomMarks';
import { DishImage } from '../ui/DishImage';

export function CornerShowcaseCards() {
  const menu = useStore((s) => s.menu);
  const cart = useStore((s) => s.cart);
  const detectedLocale = useStore((s) => s.detectedLocale);
  const lastAddedId = useStore((s) => s.lastAddedId);
  const addItem = useStore((s) => s.addItem);
  const decrementItem = useStore((s) => s.decrementItem);
  const reduced = useReducedMotion();

  const special = menu.find((m) => m.featured === 'special') ?? menu[0];
  const legend = menu.find((m) => m.featured === 'legend') ?? menu[1];

  const specialQty = cart.find((c) => c.itemId === special.id)?.qty ?? 0;
  const legendQty = cart.find((c) => c.itemId === legend.id)?.qty ?? 0;

  const specialSoldOut = special.status === 'soldout' || special.stock <= 0;
  const legendSoldOut = legend.status === 'soldout' || legend.stock <= 0;
  const legendLowStock = !legendSoldOut && legend.stock < 5;

  return (
    <div className="relative z-20 grid grid-cols-2 gap-2.5 sm:gap-3.5 pt-4">
      {/* Top-Left (-1.5deg): Chef's Special & Fast Moving Dish */}
      <motion.article
        animate={
          lastAddedId === special.id
            ? { scale: [1, 0.96, 1.01, 1], rotate: -1.5 }
            : reduced || specialSoldOut
              ? { scale: 1, rotate: -1.5 }
              : {
                  scale: 1,
                  rotate: -1.5,
                  borderColor: ['#F5A623', '#C85A32', '#F5A623'],
                }
        }
        transition={
          lastAddedId === special.id
            ? { type: 'spring', stiffness: 340, damping: 20 }
            : { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
        }
        className="tactile-slip tactile-slip-grain paper-curl-corner relative overflow-visible rounded-xl border-2 border-gold bg-[#FFFBF2] px-2.5 pb-2.5 pt-8"
      >
        <CornerBrackets />

        {/* Pronounced flickering fast-moving ribbon */}
        <motion.div
          animate={
            reduced || specialSoldOut
              ? undefined
              : {
                  opacity: [1, 0.35, 1, 0.45, 1],
                  scale: [1, 1.05, 0.98, 1.04, 1],
                }
          }
          transition={{ duration: 1.15, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-3.5 -left-1 z-20 inline-flex max-w-[calc(100%-52px)] items-center gap-1 rounded-full border border-ink/30 bg-gold px-1.5 sm:px-2 py-0.5 text-[8.5px] sm:text-[10px] font-extrabold text-ink shadow-sm tabular-nums whitespace-nowrap"
        >
          <motion.span
            aria-hidden="true"
            animate={
              reduced || specialSoldOut
                ? undefined
                : { scale: [1, 1.5, 1], backgroundColor: ['#C85A32', '#231712', '#C85A32'] }
            }
            transition={{ duration: 0.75, repeat: Infinity }}
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-clay"
          />
          <span className="truncate">
            {specialSoldOut
              ? 'Sold Out Today'
              : `Fast moving: ${special.stock} left!`}
          </span>
        </motion.div>

        {/* Big circular overhead photo dominating the card */}
        <div className="absolute -right-2.5 -top-6 z-10">
          <DishImage
            imageKey={special.imageKey}
            name={special.name}
            sizeClass="w-[68px] h-[68px] sm:w-[82px] sm:h-[82px] border-[2.5px] shadow-slip-lifted"
            desaturated={specialSoldOut}
            priority
          />
        </div>

        {/* Flickering Chef's Special stamp */}
        <motion.p
          animate={
            reduced || specialSoldOut
              ? undefined
              : { opacity: [1, 0.42, 1, 0.55, 1], x: [0, 1, 0] }
          }
          transition={{ duration: 1.25, delay: 0.25, repeat: Infinity, ease: 'easeInOut' }}
          className="inline-flex items-center gap-1 rounded bg-gold/30 px-1.5 py-0.5 text-[9px] sm:text-[9.5px] font-extrabold uppercase tracking-wider text-ink"
        >
          <span aria-hidden="true" className="text-clay">✦</span>
          <span>Chef&apos;s Special</span>
        </motion.p>

        <h2 className="font-display-serif mt-1 pr-12 sm:pr-16 text-[13px] sm:text-[14px] font-semibold leading-tight text-ink line-clamp-2">
          {special.name}
        </h2>
        <p className="mt-0.5 pr-12 text-[9.5px] font-medium text-ink/60 truncate">
          {special.description}
        </p>

        <div className="mt-2 flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <VegDot veg={special.veg} size={13} />
            <span className="text-[13px] font-extrabold text-ink tabular-nums">
              {formatINR(special.price)}
            </span>
            {special.anchorPrice && (
              <span className="text-[10.5px] line-through text-ink/45 tabular-nums">
                {formatINR(special.anchorPrice)}
              </span>
            )}
          </div>

          {specialQty > 0 ? (
            <div className="inline-flex min-h-[32px] items-center gap-0.5 rounded-full border border-brass bg-linen px-1 py-0.5 text-[11px] font-bold text-ink tabular-nums">
              <button
                type="button"
                aria-label={`Remove one ${special.name}`}
                onClick={() => decrementItem(special.id)}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full hover:bg-slip"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span>{specialQty}</span>
              <button
                type="button"
                aria-label={`Add one more ${special.name}`}
                onClick={() => addItem(special.id)}
                disabled={specialQty >= special.stock}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full hover:bg-slip disabled:opacity-40"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={specialSoldOut}
              onClick={() => addItem(special.id)}
              className="inline-flex min-h-[34px] cursor-pointer items-center rounded-full border border-ink/25 bg-gold px-2.5 py-1 text-[12px] font-extrabold text-ink shadow-sm transition-transform active:scale-95 disabled:opacity-40"
            >
              {t('addShort', detectedLocale)}
            </button>
          )}
        </div>
      </motion.article>

      {/* Top-Right (+1.5deg): House Legend / Bestseller */}
      <motion.article
        animate={
          lastAddedId === legend.id
            ? { scale: [1, 0.96, 1.01, 1], rotate: 1.5 }
            : reduced || legendSoldOut
              ? { scale: 1, rotate: 1.5 }
              : {
                  scale: 1,
                  rotate: 1.5,
                  borderColor: legendLowStock
                    ? ['#F5A623', '#C85A32', '#F5A623']
                    : ['#B8893B', '#F5A623', '#B8893B'],
                }
        }
        transition={
          lastAddedId === legend.id
            ? { type: 'spring', stiffness: 340, damping: 20 }
            : { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }
        }
        className={clsx(
          'tactile-slip tactile-slip-grain paper-curl-corner relative overflow-visible rounded-xl border-2 px-2.5 pb-2.5 pt-8',
          legendLowStock ? 'border-gold bg-[#FFFBF2]' : 'border-brass bg-[#FFFDF6]'
        )}
      >
        <CornerBrackets />

        {/* Engraved star stamp or flickering fast-moving pill */}
        {legendLowStock ? (
          <motion.div
            animate={
              reduced
                ? undefined
                : { opacity: [1, 0.35, 1, 0.45, 1], scale: [1, 1.05, 0.98, 1.04, 1] }
            }
            transition={{ duration: 1.15, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-3.5 -left-1 z-20 inline-flex max-w-[calc(100%-52px)] items-center gap-1 rounded-full border border-ink/30 bg-gold px-1.5 sm:px-2 py-0.5 text-[8.5px] sm:text-[10px] font-extrabold text-ink shadow-sm tabular-nums whitespace-nowrap"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-clay" aria-hidden="true" />
            <span className="truncate">Fast moving: {legend.stock} left!</span>
          </motion.div>
        ) : (
          <motion.div
            animate={
              reduced
                ? undefined
                : { opacity: [1, 0.45, 1, 0.6, 1], scale: [1, 1.05, 1, 1.04, 1] }
            }
            transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-3.5 -left-1 z-20 inline-flex max-w-[calc(100%-52px)] items-center gap-1 rounded-full border border-brass bg-gold/35 px-1.5 sm:px-2 py-0.5 text-[8.5px] sm:text-[10px] font-extrabold text-ink shadow-sm tabular-nums whitespace-nowrap"
          >
            <motion.span
              animate={reduced ? undefined : { rotate: [0, 14, -10, 0], scale: [1, 1.18, 1] }}
              transition={{ duration: 1.35, repeat: Infinity }}
              className="inline-flex shrink-0"
            >
              <EngravedStarEmblem size={13} />
            </motion.span>
            <span className="truncate">
              {t('houseLegendLabel', detectedLocale)} ★ {legend.rating.toFixed(1)}
            </span>
          </motion.div>
        )}

        {/* Big circular overhead photo dominating the card */}
        <div className="absolute -right-2.5 -top-6 z-10">
          <DishImage
            imageKey={legend.imageKey}
            name={legend.name}
            sizeClass="w-[68px] h-[68px] sm:w-[82px] sm:h-[82px] border-[2.5px] shadow-slip-lifted"
            desaturated={legendSoldOut}
            priority
          />
        </div>

        {/* Flickering Bestseller line */}
        <motion.p
          animate={
            reduced
              ? undefined
              : { opacity: [1, 0.45, 1, 0.65, 1] }
          }
          transition={{ duration: 1.4, delay: 0.3, repeat: Infinity, ease: 'easeInOut' }}
          className="inline-flex max-w-[calc(100%-46px)] items-center gap-1 rounded bg-sage/15 px-1.5 py-0.5 text-[9px] sm:text-[9.5px] font-extrabold uppercase tracking-wider text-sage truncate"
        >
          <span>★ Bestseller</span>
        </motion.p>

        <h2 className="font-display-serif mt-1 pr-12 sm:pr-16 text-[13px] sm:text-[14px] font-semibold leading-tight text-ink line-clamp-2">
          {legend.name}
        </h2>
        <p className="mt-0.5 pr-12 text-[9.5px] font-medium text-ink/60 truncate">
          {legend.description}
        </p>

        <div className="mt-2 flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <VegDot veg={legend.veg} size={13} />
            <span className="text-[13px] font-extrabold text-ink tabular-nums">
              {formatINR(legend.price)}
            </span>
            {legend.anchorPrice && (
              <span className="text-[10.5px] line-through text-ink/45 tabular-nums">
                {formatINR(legend.anchorPrice)}
              </span>
            )}
          </div>

          {legendQty > 0 ? (
            <div className="inline-flex min-h-[32px] items-center gap-0.5 rounded-full border border-brass bg-linen px-1 py-0.5 text-[11px] font-bold text-ink tabular-nums">
              <button
                type="button"
                aria-label={`Remove one ${legend.name}`}
                onClick={() => decrementItem(legend.id)}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full hover:bg-slip"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span>{legendQty}</span>
              <button
                type="button"
                aria-label={`Add one more ${legend.name}`}
                onClick={() => addItem(legend.id)}
                disabled={legendQty >= legend.stock}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full hover:bg-slip disabled:opacity-40"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={legendSoldOut}
              onClick={() => addItem(legend.id)}
              className="inline-flex min-h-[34px] cursor-pointer items-center rounded-full border border-brass bg-linen px-2.5 py-1 text-[12px] font-extrabold text-ink shadow-sm transition-transform hover:bg-gold/30 active:scale-95 disabled:opacity-40"
            >
              {t('addShort', detectedLocale)}
            </button>
          )}
        </div>
      </motion.article>
    </div>
  );
}
