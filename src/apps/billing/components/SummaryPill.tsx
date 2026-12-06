import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotionPreference } from '../hooks/useReducedMotion';
import { formatINR } from '../lib/format';
import { SPRING_SETTLE } from '../lib/motion';
import { AnimatedNumber } from './AnimatedNumber';

interface CountSummaryPillProps {
  label: string;
  count: number;
  variant: 'running' | 'final';
}

export function CountSummaryPill({
  label,
  count,
  variant,
}: CountSummaryPillProps) {
  const reducedMotion = useReducedMotionPreference();

  const styles =
    variant === 'running'
      ? 'border-turmeric bg-turmeric-wash text-tamarind'
      : 'border-cardamom bg-cardamom-wash text-tamarind';

  const dotStyle =
    variant === 'running' ? 'bg-turmeric' : 'bg-cardamom';

  return (
    <div
      className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-full border-[1.5px] px-4 py-1.5 text-[14px] font-bold shadow-[0_1px_2px_rgba(30,22,18,0.06)] ${styles}`}
      aria-live="polite"
      aria-atomic="true"
    >
      <span
        className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotStyle}`}
        aria-hidden="true"
      />
      <span className="whitespace-nowrap">{label}</span>
      <span className="relative inline-flex h-6 min-w-[22px] items-center justify-center overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={count}
            initial={
              reducedMotion ? { opacity: 0 } : { y: 14, opacity: 0 }
            }
            animate={
              reducedMotion ? { opacity: 1 } : { y: 0, opacity: 1 }
            }
            exit={
              reducedMotion ? { opacity: 0 } : { y: -14, opacity: 0 }
            }
            transition={SPRING_SETTLE}
            className="tabular-nums-strict inline-block text-[15px] font-extrabold text-tamarind"
          >
            {count}
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  );
}

interface SettledTotalPillProps {
  amountRupees: number;
}

export function SettledTotalPill({ amountRupees }: SettledTotalPillProps) {
  const reducedMotion = useReducedMotionPreference();
  const prevRef = useRef(amountRupees);
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (prevRef.current !== amountRupees) {
      prevRef.current = amountRupees;
      setPulseKey((k) => k + 1);
    }
  }, [amountRupees]);

  return (
    <motion.div
      key={pulseKey}
      initial={
        pulseKey > 0 && !reducedMotion ? { scale: 1.06 } : { scale: 1 }
      }
      animate={{ scale: 1 }}
      transition={SPRING_SETTLE}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-[1.5px] border-brass bg-cream px-4 py-1.5 text-tamarind shadow-[0_1px_2px_rgba(30,22,18,0.06)]"
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="whitespace-nowrap text-[14px] font-bold text-tamarind/85">
        Today&apos;s Settled:
      </span>
      <AnimatedNumber
        value={amountRupees}
        format={formatINR}
        durationSec={0.6}
        className="fraunces-optical tabular-nums-strict min-w-[82px] text-right text-[18px] font-bold leading-none text-tamarind"
      />
    </motion.div>
  );
}
