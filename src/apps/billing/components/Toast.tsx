import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotionPreference } from '../hooks/useReducedMotion';
import { SPRING_SETTLE } from '../lib/motion';
import type { ToastItem } from '../types';

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (toastId: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  const reducedMotion = useReducedMotionPreference();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed right-6 top-[156px] z-40 flex flex-col items-end gap-2.5 xl:right-10"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout={!reducedMotion}
            initial={
              reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24, y: -6 }
            }
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
            transition={SPRING_SETTLE}
            className="pointer-events-auto flex items-center gap-3 rounded-[14px] border border-brass bg-cream px-4 py-2 text-tamarind shadow-[0_10px_24px_-6px_rgba(30,22,18,0.18)]"
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full bg-cardamom"
            />
            <span className="text-[14px] font-bold">{toast.message}</span>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-[18px] font-bold text-tamarind/70 transition-colors hover:bg-cream-edge/40 hover:text-tamarind"
            >
              ×
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
