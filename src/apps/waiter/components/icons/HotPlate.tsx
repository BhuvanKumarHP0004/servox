import { motion } from 'framer-motion';
import { useReducedMotionPreference } from '../../../../hooks/useReducedMotion';

export function HotPlateIcon({ className = 'h-9 w-9' }: { className?: string }) {
  const reducedMotion = useReducedMotionPreference();
  const steamAnim = (delay: number) =>
    reducedMotion
      ? undefined
      : { y: [2, -4, 2], opacity: [0.45, 1, 0.45], transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay } };

  return (
    <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <motion.path d="M12 10.5c-1.2-2.2 1.2-3.8 0-6" animate={steamAnim(0)} />
      <motion.path d="M18 9.5c-1.2-2.4 1.2-4 0-6.5" animate={steamAnim(0.35)} />
      <motion.path d="M24 10.5c-1.2-2.2 1.2-3.8 0-6" animate={steamAnim(0.7)} />
      <path d="M18 14v-1.5" />
      <circle cx="18" cy="12" r="1" fill="currentColor" stroke="none" />
      <path d="M7 25c0-6.2 4.9-11 11-11s11 4.8 11 11" />
      <path d="M4.5 25.5h27" />
      <path d="M6.5 25.5c1 3 3.2 4.5 6.5 4.5h10c3.3 0 5.5-1.5 6.5-4.5" />
    </svg>
  );
}
