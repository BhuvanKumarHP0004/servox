import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotionPreference } from '../../../hooks/useReducedMotion';
import { SPRING_SETTLE } from '../lib/motion';
import type { ToastItem } from '../types';

export function ToastStack({
  toasts,
  onGoToTable,
  onDismiss,
}: {
  toasts: ToastItem[];
  onGoToTable: (tableId: number, toastId: string) => void;
  onDismiss: (toastId: string) => void;
}) {
  const reducedMotion = useReducedMotionPreference();

  return (
    <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed right-6 top-[106px] z-40 flex flex-col items-end gap-2.5">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24, y: -6 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
            transition={SPRING_SETTLE}
            className="pointer-events-auto flex items-center gap-3 rounded-[14px] border border-brass bg-paper px-4 py-2.5 text-tamarind shadow-[0_10px_24px_-6px_rgba(30,22,18,0.20)]"
          >
            <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-brass" />
            <span className="text-[14px] font-bold">{toast.message}</span>
            <button
              type="button"
              onClick={() => onGoToTable(toast.tableId, toast.id)}
              className="min-h-[44px] cursor-pointer rounded-full border border-brass/50 bg-alabaster px-3.5 py-1.5 text-[14px] font-extrabold text-tamarind underline decoration-brass underline-offset-2 transition-colors hover:bg-turmeric-wash"
            >
              Go to table
            </button>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="min-h-[44px] min-w-[44px] cursor-pointer rounded-full text-[16px] font-bold text-tamarind/70 hover:bg-paper-edge/40 hover:text-tamarind"
            >
              ×
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
