import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Dish } from '../../data/menu';
import { ChiliIcon, DietaryMark, StarBrassIcon } from '../common/Icons';
import { AvailabilityPill } from './AvailabilityPill';
import { DishImage } from './DishImage';
import { QtyStepper } from './QtyStepper';
import { SoldOutStamp } from './SoldOutStamp';

interface DishCardProps {
  dish: Dish;
  index: number;
  qty: number;
  highlighted: boolean;
  highlightReady: boolean;
  onAdd: (id: string) => void;
  onIncrement: (id: string) => void;
  onDecrement: (id: string) => void;
  onSimilarViaVoice: (dish: Dish) => void;
}

const inr = new Intl.NumberFormat('en-IN');

function deterministicTilt(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % 997;
  }
  const tilts = [-1.4, 1.1, -0.8, 1.4, -1.1, 0.7];
  return tilts[hash % tilts.length];
}

function deterministicShape(id: string): string {
  const shapes = ['paper-cut-a', 'paper-cut-b', 'paper-cut-c'];
  return shapes[id.length % shapes.length];
}

export const DishCard = forwardRef<HTMLElement, DishCardProps>(function DishCard(
  {
    dish,
    index,
    qty,
    highlighted,
    highlightReady,
    onAdd,
    onIncrement,
    onDecrement,
    onSimilarViaVoice,
  },
  ref
) {
  const soldOut = dish.availability.status === 'soldout';
  const tilt = deterministicTilt(dish.id);
  const shapeClass = deterministicShape(dish.id);

  return (
    <motion.article
      ref={ref}
      id={`dish-card-${dish.id}`}
      layout
      initial={{ opacity: 0, y: 20, rotate: tilt * 1.3 }}
      animate={{ opacity: 1, y: 0, rotate: tilt }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
      transition={{
        type: 'spring',
        stiffness: 260,
        damping: 24,
        delay: Math.min(index * 0.03, 0.18),
      }}
      className={`group relative overflow-visible pt-2.5 pb-3 px-3 border transition-shadow ${shapeClass} ${
        soldOut
          ? 'bg-sepia/35 border-ink/15 shadow-paper'
          : 'bg-diner-paper-raised border-brass/30 shadow-paper hover:shadow-paper-lifted'
      } ${
        highlighted
          ? 'ring-2 ring-diner-saffron border-diner-saffron shadow-paper-lifted'
          : ''
      }`}
    >
      {/* Sold out stamped ink badge */}
      {soldOut && <SoldOutStamp />}

      {/* 1. Large hero cafe-dish photo (significantly larger than description) */}
      <div className="relative mb-2.5">
        <motion.div
          whileHover={soldOut ? undefined : { scale: 1.02, y: -2 }}
          whileTap={soldOut ? undefined : { scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          className={`overflow-hidden rounded-[14px] p-1 bg-diner-paper-raised border shadow-paper ${
            soldOut ? 'border-sepia' : 'border-brass/55'
          }`}
        >
          <DishImage
            src={dish.imageUrl}
            fallbackUrls={dish.fallbackImageUrls}
            alt={dish.imageAlt}
            dishName={dish.name}
            fillWidth
            height={162}
            soldOut={soldOut}
            className="rounded-[10px]"
          />
        </motion.div>

        {/* Attractive flickering Best Seller / Chef's Special / Fast Moving badge */}
        {!soldOut && dish.spotlight && (
          <motion.div
            animate={
              dish.spotlight === 'best-seller'
                ? {
                    scale: [1, 1.05, 1, 1.03, 1],
                    boxShadow: [
                      '0 2px 8px rgba(245,166,35,0.35)',
                      '0 0 18px rgba(245,166,35,0.85)',
                      '0 2px 8px rgba(245,166,35,0.35)',
                      '0 0 14px rgba(184,137,59,0.75)',
                      '0 2px 8px rgba(245,166,35,0.35)',
                    ],
                  }
                : dish.spotlight === 'chefs-special'
                  ? {
                      scale: [1, 1.045, 1, 1.03, 1],
                      boxShadow: [
                        '0 2px 8px rgba(232,93,36,0.35)',
                        '0 0 20px rgba(232,93,36,0.88)',
                        '0 2px 8px rgba(232,93,36,0.35)',
                        '0 0 14px rgba(245,166,35,0.72)',
                        '0 2px 8px rgba(232,93,36,0.35)',
                      ],
                    }
                  : {
                      scale: [1, 1.05, 1, 1.035, 1],
                      boxShadow: [
                        '0 2px 8px rgba(42,123,79,0.32)',
                        '0 0 18px rgba(42,123,79,0.82)',
                        '0 2px 8px rgba(42,123,79,0.32)',
                        '0 0 14px rgba(245,166,35,0.6)',
                        '0 2px 8px rgba(42,123,79,0.32)',
                      ],
                    }
            }
            transition={{
              duration: 1.45,
              times: [0, 0.18, 0.36, 0.54, 1],
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className={`absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1.5 overflow-hidden rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.07em] ${
              dish.spotlight === 'best-seller'
                ? 'border-brass bg-turmeric text-ink'
                : dish.spotlight === 'chefs-special'
                  ? 'border-brass-light bg-diner-saffron text-diner-paper'
                  : 'border-brass-light/80 bg-cardamom text-diner-paper'
            }`}
          >
            {/* Shimmer sheen sweep */}
            <motion.span
              aria-hidden="true"
              animate={{ x: ['-120%', '180%'] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6 }}
              className="pointer-events-none absolute inset-y-0 w-7 -skew-x-12 bg-diner-paper/35"
            />
            <span className="relative z-10 inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-current animate-ping" />
              {dish.spotlight === 'best-seller'
                ? 'Best Seller'
                : dish.spotlight === 'chefs-special'
                  ? "Chef's Special"
                  : 'Fast Moving'}
            </span>
          </motion.div>
        )}
      </div>

      {/* 2. Category & Dietary Tag + 3. Rating Badge */}
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 min-w-0">
          <DietaryMark veg={dish.veg} className="w-3 h-3 shrink-0" />
          <span className="font-sans text-[8.5px] font-bold tracking-[0.05em] uppercase text-ink/70 truncate">
            {dish.style} • {dish.veg ? 'VEG' : 'NON-VEG'}
          </span>
        </div>

        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-turmeric/15 border border-brass/30 font-sans text-[9.5px] font-semibold tabular-price text-ink shrink-0">
          <StarBrassIcon className="w-2.5 h-2.5 text-brass" />
          {dish.rating.toFixed(1)}
          <span className="text-ink/55 font-normal">({dish.ratingCount})</span>
        </span>
      </div>

      {/* Dish Name & optional chili heat */}
      <div className="mt-1.5 flex items-start justify-between gap-1">
        <h3
          className={`font-serif font-semibold text-[17px] leading-[1.15] ${
            soldOut ? 'text-ink/65' : 'text-ink'
          }`}
        >
          {dish.name}
        </h3>
        {dish.heat > 0 && (
          <span
            className="inline-flex items-center text-chili/80 shrink-0 mt-0.5"
            aria-label={`Spice level ${dish.heat} of 3`}
          >
            {Array.from({ length: dish.heat }).map((_, i) => (
              <ChiliIcon key={i} className="w-2.5 h-2.5 -ml-0.5 first:ml-0" />
            ))}
          </span>
        )}
      </div>

      {/* Concise 2-line description */}
      <p className="mt-1 font-sans text-[11.5px] leading-snug text-ink/70 line-clamp-2">
        {dish.description}
      </p>

      {/* 4. Live Availability Status */}
      <div className="mt-2">
        <AvailabilityPill
          availability={dish.availability}
          highlightReady={highlightReady && dish.availability.status === 'ready'}
        />
      </div>

      {/* 5. Price (bottom-left) & Add / Stepper / Similar via Voice (bottom-right) */}
      <div className="mt-3 pt-2 border-t border-dashed border-brass/30 flex items-center justify-between gap-1.5">
        <span
          className={`font-sans font-bold text-sm tabular-price ${
            soldOut ? 'text-ink/50' : 'text-ink'
          }`}
        >
          ₹{inr.format(dish.price)}
        </span>

        <QtyStepper
          dishId={dish.id}
          dishName={dish.name}
          qty={qty}
          soldOut={soldOut}
          onAdd={() => onAdd(dish.id)}
          onIncrement={() => onIncrement(dish.id)}
          onDecrement={() => onDecrement(dish.id)}
          onSimilarViaVoice={() => onSimilarViaVoice(dish)}
        />
      </div>
    </motion.article>
  );
});
