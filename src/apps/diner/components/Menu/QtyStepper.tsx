import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { MicIcon, MinusIcon, PlusIcon } from '../common/Icons';
import { useReducedMotionPreference } from '../../hooks/useReducedMotion';

interface QtyStepperProps {
  dishId: string;
  dishName: string;
  qty: number;
  soldOut: boolean;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
  onSimilarViaVoice: () => void;
}

const CONFETTI_OFFSETS = [
  { x: -16, y: -18 },
  { x: 0, y: -22 },
  { x: 16, y: -17 },
  { x: -20, y: -4 },
  { x: 20, y: -5 },
  { x: -12, y: 12 },
  { x: 13, y: 12 },
];

export function QtyStepper({
  dishName,
  qty,
  soldOut,
  onAdd,
  onIncrement,
  onDecrement,
  onSimilarViaVoice,
}: QtyStepperProps) {
  const reducedMotion = useReducedMotionPreference();
  const [popKey, setPopKey] = useState(0);

  if (soldOut) {
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          onClick={onSimilarViaVoice}
          className="min-h-[36px] px-2.5 py-1.5 rounded-full border border-brass/70 bg-diner-paper-raised/90 text-ink text-[10.5px] font-semibold inline-flex items-center gap-1 hover:border-diner-diner-saffron active:scale-95 transition whitespace-nowrap"
        >
          <MicIcon className="w-3 h-3 text-diner-diner-saffron shrink-0" />
          <span>Similar via Voice</span>
        </button>
      </div>
    );
  }

  const handleFirstAdd = () => {
    setPopKey((k) => k + 1);
    onAdd();
  };

  return (
    <div className="relative flex items-center justify-end">
      {/* Tiny turmeric confetti pop on first Add */}
      {!reducedMotion && popKey > 0 && (
        <div
          key={`confetti-${popKey}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          {CONFETTI_OFFSETS.map((pt, i) => (
            <motion.span
              key={i}
              initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
              animate={{ x: pt.x, y: pt.y, scale: 0.2, opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className={`absolute w-1.5 h-1.5 rounded-full ${
                i % 2 === 0 ? 'bg-turmeric' : 'bg-diner-diner-saffron'
              }`}
            />
          ))}
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {qty === 0 ? (
          <motion.button
            key="add-btn"
            type="button"
            onClick={handleFirstAdd}
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.88 }}
            whileTap={{ scale: 0.94 }}
            transition={{ duration: 0.14 }}
            aria-label={`Add ${dishName} to plate`}
            className="min-h-[36px] px-3.5 py-1.5 rounded-full border border-brass/80 text-ink font-sans font-bold text-xs shadow-sm active:translate-y-0.5 transition-transform whitespace-nowrap cursor-pointer"
            style={{
              background: 'linear-gradient(180deg, #F5CB70 0%, #D9A74A 52%, #B8893B 100%)',
              boxShadow:
                '0 2px 6px rgba(184,137,59,0.34), inset 0 1px 1px rgba(255,253,249,0.75)',
            }}
          >
            + Add
          </motion.button>
        ) : (
          <motion.div
            key="qty-stepper"
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.88 }}
            transition={{ duration: 0.14 }}
            className="min-h-[36px] inline-flex items-center rounded-full bg-diner-paper border border-brass/75 shadow-sm px-1"
          >
            <button
              type="button"
              aria-label={`Decrease ${dishName}`}
              onClick={onDecrement}
              className="w-7 h-7 rounded-full flex items-center justify-center text-ink hover:bg-turmeric/20 active:scale-90 transition cursor-pointer"
            >
              <MinusIcon className="w-3 h-3" />
            </button>
            <span className="px-1.5 text-xs font-bold tabular-price text-ink min-w-[18px] text-center">
              {qty}
            </span>
            <button
              type="button"
              aria-label={`Increase ${dishName}`}
              onClick={onIncrement}
              className="w-7 h-7 rounded-full flex items-center justify-center text-ink hover:bg-turmeric/20 active:scale-90 transition cursor-pointer"
            >
              <PlusIcon className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
