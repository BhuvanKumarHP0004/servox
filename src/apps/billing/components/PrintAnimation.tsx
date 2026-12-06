import { motion } from 'framer-motion';
import { useReducedMotionPreference } from '../hooks/useReducedMotion';
import type { TableBill } from '../types';
import { ReceiptSlip } from './ReceiptSlip';

interface PrintAnimationProps {
  table: TableBill;
  nowMs: number;
  jobKey: number;
}

/**
 * Non-modal thermal printer slot & downward feed preview inside the inspector.
 */
export function PrintAnimation({ table, nowMs, jobKey }: PrintAnimationProps) {
  const reducedMotion = useReducedMotionPreference();

  return (
    <div
      key={jobKey}
      aria-live="polite"
      className="relative mx-auto w-full max-w-[330px]"
    >
      {/* Brass-rimmed thermal printer slot */}
      <div className="relative z-20 mx-auto mb-1 w-full rounded-[12px] border border-brass bg-cream p-2 shadow-sm">
        <div className="flex items-center justify-between px-1 pb-1.5">
          <span className="text-[14px] font-bold text-tamarind">
            Printing {table.billNumber ? `Bill #${table.billNumber}` : table.label}…
          </span>
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-cardamom"
          />
        </div>
        <div className="brass-hardware-horizontal h-3.5 w-full rounded-full border border-tamarind/30 p-[3px]">
          <div className="h-full w-full rounded-full bg-tamarind/85" />
        </div>
      </div>

      {/* Receipt feeding downward from the slot */}
      <div className="overflow-hidden pt-0.5">
        <motion.div
          initial={
            reducedMotion
              ? { opacity: 0 }
              : { clipPath: 'inset(0% 0% 100% 0%)', y: -12 }
          }
          animate={
            reducedMotion
              ? { opacity: 1 }
              : { clipPath: 'inset(0% 0% 0% 0%)', y: 0 }
          }
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : {
                  duration: 1.55,
                  ease: [0.25, 0.85, 0.35, 1],
                }
          }
          className="thermal-feed-jitter"
        >
          <ReceiptSlip table={table} nowMs={nowMs} />
        </motion.div>
      </div>
    </div>
  );
}
