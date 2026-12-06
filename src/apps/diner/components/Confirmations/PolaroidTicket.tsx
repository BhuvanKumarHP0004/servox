import { motion } from 'framer-motion';
import { Dish } from '../../data/menu';
import { DietaryMark, MinusIcon, PlusIcon } from '../common/Icons';
import { DishImage } from '../Menu/DishImage';

interface PolaroidTicketProps {
  dish: Dish;
  qty: number;
  note?: string;
  rotationDeg: number;
  isSuggestion?: boolean;
  onIncrement: () => void;
  onDecrement: () => void;
  onAcceptSuggestion?: () => void;
}

export function PolaroidTicket({
  dish,
  qty,
  note,
  rotationDeg,
  isSuggestion = false,
  onIncrement,
  onDecrement,
  onAcceptSuggestion,
}: PolaroidTicketProps) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.6, y: 16, rotate: 0 }}
      animate={{ opacity: 1, scale: 1, y: 0, rotate: rotationDeg }}
      exit={{
        opacity: 0,
        scale: 0.35,
        x: 90,
        y: 160,
        transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
      }}
      transition={{ type: 'spring', stiffness: 280, damping: 22 }}
      className="pointer-events-auto relative w-[94px] sm:w-[110px] bg-diner-paper-raised border border-brass/30 p-1.5 pb-2 shadow-paper-lifted select-none"
      style={{ borderRadius: '10px 12px 10px 12px' }}
    >
      {/* Washi tape strip in turmeric 70% */}
      <span
        aria-hidden="true"
        className="absolute -top-2 left-1/2 -translate-x-1/2 w-10 h-3 bg-turmeric/70 border border-brass/25 -rotate-[2.5deg] z-10"
      />

      {/* Square dish photo */}
      <div className="relative w-full aspect-square overflow-hidden rounded-[6px] border border-ink/10">
        <DishImage
          src={dish.imageUrl}
          fallbackUrls={dish.fallbackImageUrls}
          alt={dish.imageAlt}
          dishName={dish.name}
          size={104}
          className="!w-full !h-full"
        />
        <span className="absolute top-1 left-1 bg-diner-paper-raised/95 w-4 h-4 rounded-[4px] shadow-sm inline-flex items-center justify-center">
          <DietaryMark veg={dish.veg} className="w-3 h-3" />
        </span>
      </div>

      {/* Handwritten-style modifier note tag */}
      {note && (
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mt-1 px-1.5 py-0.5 bg-turmeric/25 border border-brass/50 text-[9px] font-bold tracking-wider uppercase text-ink text-center -rotate-1 rounded"
        >
          {note}
        </motion.div>
      )}

      {/* Dish Name in Fraunces */}
      <p className="mt-1.5 font-serif font-semibold text-[11.5px] leading-tight text-ink truncate text-center px-0.5">
        {dish.name}
      </p>

      {/* Stepper or Suggestion Add button */}
      {isSuggestion ? (
        <button
          type="button"
          onClick={onAcceptSuggestion}
          className="mt-1.5 w-full min-h-[28px] rounded-full bg-diner-diner-saffron text-diner-paper text-[10.5px] font-bold tracking-wide shadow-sm active:scale-95 transition-transform"
        >
          + Add ₹{dish.price}
        </button>
      ) : (
        <div className="mt-1.5 flex items-center justify-center gap-1">
          <button
            type="button"
            aria-label={`Remove one ${dish.name}`}
            onClick={onDecrement}
            className="w-6 h-6 rounded-full border border-brass/40 bg-diner-paper flex items-center justify-center text-ink hover:border-diner-diner-saffron active:scale-90 transition"
          >
            <MinusIcon className="w-2.5 h-2.5" />
          </button>
          <span className="font-sans font-bold text-xs tabular-price min-w-[16px] text-center text-ink">
            {qty}
          </span>
          <button
            type="button"
            aria-label={`Add one ${dish.name}`}
            onClick={onIncrement}
            className="w-6 h-6 rounded-full border border-brass/40 bg-diner-paper flex items-center justify-center text-ink hover:border-diner-diner-saffron active:scale-90 transition"
          >
            <PlusIcon className="w-2.5 h-2.5" />
          </button>
        </div>
      )}
    </motion.div>
  );
}
