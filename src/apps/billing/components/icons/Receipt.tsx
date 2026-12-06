import { motion } from 'framer-motion';
import { useReducedMotionPreference } from '../../hooks/useReducedMotion';

export function ReceiptIcon({ className = 'h-8 w-8' }: { className?: string }) {
  const reducedMotion = useReducedMotionPreference();

  return (
    <motion.svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      animate={
        reducedMotion
          ? undefined
          : {
              opacity: [0.8, 1, 0.8],
              y: [0, -2, 0],
              transition: {
                duration: 2.6,
                repeat: Infinity,
                ease: 'easeInOut',
              },
            }
      }
    >
      <path d="M9 5.5h18v25l-3-2-3 2-3-2-3 2-3-2-3 2v-25Z" />
      <path d="M13 12h10" />
      <path d="M13 17h10" />
      <path d="M13 22h6" />
    </motion.svg>
  );
}
