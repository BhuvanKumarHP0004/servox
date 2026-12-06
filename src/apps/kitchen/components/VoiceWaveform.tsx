import { motion } from 'framer-motion';
import { useReducedMotionPreference } from '../../../hooks/useReducedMotion';

const BAR_PROFILES = [
  { min: 0.28, peak: 0.72, duration: 0.68, delay: 0.0 },
  { min: 0.35, peak: 0.96, duration: 0.56, delay: 0.09 },
  { min: 0.24, peak: 0.82, duration: 0.64, delay: 0.17 },
  { min: 0.42, peak: 1.0, duration: 0.52, delay: 0.05 },
  { min: 0.26, peak: 0.88, duration: 0.62, delay: 0.21 },
  { min: 0.34, peak: 0.92, duration: 0.58, delay: 0.12 },
  { min: 0.25, peak: 0.68, duration: 0.7, delay: 0.25 },
];

export function VoiceWaveform() {
  const reducedMotion = useReducedMotionPreference();

  return (
    <div aria-hidden="true" className="flex h-10 items-center justify-center gap-[5px] px-2">
      {BAR_PROFILES.map((bar, idx) => (
        <motion.span
          key={idx}
          className={`w-[5px] rounded-full ${idx % 2 === 0 ? 'bg-saffron' : 'bg-turmeric'}`}
          style={{ height: '34px', originY: 0.5 }}
          initial={{ scaleY: bar.min }}
          animate={
            reducedMotion
              ? { scaleY: (bar.min + bar.peak) / 2 }
              : { scaleY: [bar.min, bar.peak, bar.min * 1.15, bar.peak * 0.85, bar.min] }
          }
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: bar.duration * 1.6, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: bar.delay }
          }
        />
      ))}
    </div>
  );
}
