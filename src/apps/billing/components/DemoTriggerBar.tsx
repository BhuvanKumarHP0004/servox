import { motion } from 'framer-motion';
import { SPRING_BUTTON } from '../lib/motion';

interface DemoTriggerBarProps {
  noVacantHint: boolean;
  onMockRunningBill: () => void;
  onMockFinalBill: () => void;
  onResetFloor: () => void;
}

export function DemoTriggerBar({
  noVacantHint,
  onMockRunningBill,
  onMockFinalBill,
  onResetFloor,
}: DemoTriggerBarProps) {
  return (
    <div
      className="inline-flex items-center gap-2 rounded-xl border border-dashed border-brass/80 bg-cream/70 px-2.5 py-1"
      aria-label="Demo simulator controls"
    >
      <span className="px-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-tamarind/70">
        DEMO
      </span>

      <motion.button
        type="button"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.98 }}
        transition={SPRING_BUTTON}
        onClick={onMockRunningBill}
        className="min-h-[44px] rounded-lg border border-turmeric bg-turmeric-wash px-3.5 text-[14px] font-bold text-tamarind transition-colors hover:bg-turmeric/20 active:bg-turmeric/30"
      >
        {noVacantHint ? 'No vacant tables' : 'Mock Running Bill'}
      </motion.button>

      <motion.button
        type="button"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.98 }}
        transition={SPRING_BUTTON}
        onClick={onMockFinalBill}
        className="min-h-[44px] rounded-lg border border-cardamom bg-cardamom-wash px-3.5 text-[14px] font-bold text-tamarind transition-colors hover:bg-cardamom/15 active:bg-cardamom/25"
      >
        Mock Final Bill
      </motion.button>

      <motion.button
        type="button"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.98 }}
        transition={SPRING_BUTTON}
        onClick={onResetFloor}
        className="min-h-[44px] rounded-lg border border-cream-edge bg-cream px-3.5 text-[14px] font-bold text-tamarind transition-colors hover:border-brass hover:bg-alabaster active:bg-cream-edge/50"
      >
        Reset Floor
      </motion.button>
    </div>
  );
}
