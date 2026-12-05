import { AnimatePresence, motion } from 'framer-motion';
import { Availability } from '../../data/menu';

interface AvailabilityPillProps {
  availability: Availability;
  highlightReady?: boolean;
}

export function AvailabilityPill({
  availability,
  highlightReady = false,
}: AvailabilityPillProps) {
  if (availability.status === 'soldout') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sepia/65 border border-chili/30 text-[10.5px] font-semibold text-chili">
        <span className="w-1.5 h-1.5 rounded-full bg-chili" aria-hidden="true" />
        Sold out
      </span>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {availability.status === 'ready' ? (
        <motion.span
          key={`ready-${availability.etaMin}`}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.92 }}
          transition={{ duration: 0.22 }}
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-cardamom/12 border text-[10.5px] font-semibold text-cardamom ${
            highlightReady ? 'border-cardamom ring-2 ring-cardamom/30' : 'border-cardamom/25'
          }`}
        >
          <span className="relative flex w-2 h-2 items-center justify-center" aria-hidden="true">
            <span className="absolute inset-0 rounded-full bg-cardamom cardamom-halo" />
            <span className="relative w-1.5 h-1.5 rounded-full bg-cardamom" />
          </span>
          <span className="tabular-price">Ready • {availability.etaMin}m</span>
        </motion.span>
      ) : (
        <motion.span
          key={`low-${availability.left}`}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.92 }}
          transition={{ duration: 0.22 }}
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-turmeric/20 border border-brass/40 text-[10.5px] font-semibold text-ink"
        >
          <span className="relative flex w-2 h-2 items-center justify-center" aria-hidden="true">
            <span className="w-1.5 h-1.5 rounded-full bg-turmeric animate-pulse" />
          </span>
          <span className="tabular-price">Only {availability.left} left</span>
        </motion.span>
      )}
    </AnimatePresence>
  );
}
