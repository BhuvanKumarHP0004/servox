import { motion } from 'framer-motion';
import { useReducedMotionPreference } from '../../../hooks/useReducedMotion';

const BARS = [
  { min: 0.3, peak: 0.78, dur: 0.75, delay: 0 },
  { min: 0.35, peak: 0.96, dur: 0.62, delay: 0.1 },
  { min: 0.25, peak: 0.86, dur: 0.7, delay: 0.18 },
  { min: 0.4, peak: 1.0, dur: 0.58, delay: 0.06 },
  { min: 0.28, peak: 0.84, dur: 0.68, delay: 0.22 },
  { min: 0.32, peak: 0.74, dur: 0.74, delay: 0.14 },
];

export function Waveform() {
  const reducedMotion = useReducedMotionPreference();
  return (
    <div aria-hidden="true" className="inline-flex h-6 items-center gap-[3.5px]">
      {BARS.map((bar, idx) => (
        <motion.span
          key={idx}
          className="w-[3.5px] rounded-full bg-turmeric"
          style={{ height: '20px', originY: 0.5 }}
          initial={{ scaleY: bar.min }}
          animate={reducedMotion ? { scaleY: 0.6 } : { scaleY: [bar.min, bar.peak, bar.min] }}
          transition={reducedMotion ? { duration: 0 } : { duration: bar.dur * 1.6, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: bar.delay }}
        />
      ))}
    </div>
  );
}
