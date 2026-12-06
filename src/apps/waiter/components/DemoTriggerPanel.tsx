import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useReducedMotionPreference } from '../../../hooks/useReducedMotion';
import { SPRING_SETTLE } from '../lib/motion';
import { ChevronIcon } from './icons';

export function DemoTriggerPanel({
  onKitchenDone,
  onCashierBill,
  onVoiceOrder,
  onResetAll,
}: {
  onKitchenDone: () => void;
  onCashierBill: () => void;
  onVoiceOrder: () => void;
  onResetAll: () => void;
}) {
  const reducedMotion = useReducedMotionPreference();
  const [isOpen, setIsOpen] = useState(true);

  return (
    <aside aria-label="Live Demo Simulator Controls" className="fixed bottom-6 right-6 z-40">
      <div className="rounded-[16px] border border-dashed border-brass bg-paper p-2 shadow-[0_12px_28px_-6px_rgba(30,22,18,0.20),inset_0_1px_0_rgba(255,253,249,0.9)]">
        <div className="flex items-center justify-between gap-4 px-2 py-1">
          <span className="text-[14px] font-extrabold uppercase tracking-[0.12em] text-brass">DEMO</span>
          <button
            type="button"
            onClick={() => setIsOpen((o) => !o)}
            aria-expanded={isOpen}
            aria-label={isOpen ? 'Collapse demo panel' : 'Expand demo panel'}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-paper-edge bg-alabaster text-tamarind transition-colors hover:bg-paper-edge/45 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-tamarind"
          >
            <ChevronIcon className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-0' : 'rotate-180'}`} />
          </button>
        </div>

        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={SPRING_SETTLE}
              className="overflow-hidden"
            >
              <div className="mt-2 grid grid-cols-2 gap-2 px-1 pb-1">
                <button
                  type="button"
                  onClick={onKitchenDone}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[10px] border border-indigo-kot/40 bg-indigo-wash px-3 py-2 text-[14px] font-bold text-tamarind transition-colors hover:border-indigo-kot hover:bg-indigo-kot hover:text-alabaster active:scale-[0.98]"
                >
                  Mock Kitchen Done
                </button>
                <button
                  type="button"
                  onClick={onCashierBill}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[10px] border border-cardamom/45 bg-cardamom-wash px-3 py-2 text-[14px] font-bold text-tamarind transition-colors hover:border-cardamom hover:bg-cardamom hover:text-alabaster active:scale-[0.98]"
                >
                  Mock Cashier Bill
                </button>
                <button
                  type="button"
                  onClick={onVoiceOrder}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[10px] border border-turmeric/75 bg-turmeric-wash px-3 py-2 text-[14px] font-bold text-tamarind transition-colors hover:border-turmeric hover:bg-turmeric active:scale-[0.98]"
                >
                  Mock Voice Order
                </button>
                <button
                  type="button"
                  onClick={onResetAll}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[10px] border border-paper-edge bg-alabaster px-3 py-2 text-[14px] font-bold text-tamarind transition-colors hover:border-tamarind/40 hover:bg-paper-edge/60 active:scale-[0.98]"
                >
                  Reset All
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  );
}
