import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotionPreference } from '../../../hooks/useReducedMotion';
import { CheckIcon, ChevronIcon } from './icons';

const KNOB_WIDTH = 44;

export function DragToSettle({ tableLabel, onComplete }: { tableLabel: string; onComplete: () => void }) {
  const reducedMotion = useReducedMotionPreference();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [maxDragX, setMaxDragX] = useState(140);
  const x = useMotionValue(0);

  useEffect(() => {
    const updateWidth = () => {
      if (!trackRef.current) return;
      const width = trackRef.current.getBoundingClientRect().width;
      setMaxDragX(Math.max(40, width - KNOB_WIDTH - 8));
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const fillWidth = useTransform(x, [0, maxDragX], ['0%', '100%']);

  return (
    <div
      ref={trackRef}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onComplete();
        }
      }}
      aria-label={`Drag or press Enter to mark ${tableLabel} served and paid`}
      className="relative flex min-h-[46px] w-full select-none items-center overflow-hidden rounded-[12px] border border-cardamom/45 bg-paper p-1 shadow-[inset_0_1px_3px_rgba(30,22,18,0.08)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-tamarind focus-visible:ring-offset-2 focus-visible:ring-offset-cardamom-wash"
    >
      <motion.div aria-hidden="true" style={{ width: fillWidth }} className="pointer-events-none absolute inset-y-0 left-0 bg-cardamom/25" />
      <span className="pointer-events-none relative z-10 w-full pl-11 pr-3 text-center text-[14px] font-bold text-tamarind/70">
        Drag: Served & Paid
      </span>
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: maxDragX }}
        dragElastic={0.04}
        dragSnapToOrigin
        style={{ x, width: KNOB_WIDTH }}
        onDragEnd={() => {
          if (x.get() >= maxDragX * 0.8) onComplete();
          else x.set(0);
        }}
        whileTap={reducedMotion ? undefined : { scale: 0.96 }}
        className="absolute left-1 z-20 flex h-[38px] cursor-grab items-center justify-center rounded-[9px] bg-cardamom text-alabaster shadow-[0_2px_4px_rgba(30,22,18,0.2)] active:cursor-grabbing"
      >
        <ChevronIcon className="h-5 w-5 -rotate-90" />
        <CheckIcon className="sr-only" />
      </motion.div>
    </div>
  );
}
