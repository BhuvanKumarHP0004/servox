import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useStore } from '../../store/useStore';

export function DemoBar() {
  const demoExpanded = useStore((s) => s.demoExpanded);
  const setDemoExpanded = useStore((s) => s.setDemoExpanded);
  const processVoiceTranscript = useStore((s) => s.processVoiceTranscript);
  const pushCartPast280 = useStore((s) => s.pushCartPast280);
  const dropItemLowStock = useStore((s) => s.dropItemLowStock);
  const otherTableOrders = useStore((s) => s.otherTableOrders);
  const sellOutItem = useStore((s) => s.sellOutItem);
  const fillCart4Plus = useStore((s) => s.fillCart4Plus);
  const previewFinalBill = useStore((s) => s.previewFinalBill);
  const cycleLanguage = useStore((s) => s.cycleLanguage);
  const resetDemo = useStore((s) => s.resetDemo);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex flex-col items-center">
      {/* Expanded simulator tray */}
      <AnimatePresence>
        {demoExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto w-full max-w-[680px] overflow-hidden border-x border-b border-dashed border-brass bg-linen/95 shadow-slip"
          >
            <div className="p-2.5 text-[11px]">
              <p className="mb-1.5 font-bold uppercase tracking-wider text-ink/70">
                Voice & Engine Simulator
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => processVoiceTranscript("What's good today?")}
                  className="cursor-pointer rounded-md border border-brass/70 bg-slip px-2 py-1 font-semibold text-ink hover:bg-gold/25"
                >
                  Voice: What&apos;s good?
                </button>
                <button
                  type="button"
                  onClick={() => processVoiceTranscript("Add today's special")}
                  className="cursor-pointer rounded-md border border-brass/70 bg-slip px-2 py-1 font-semibold text-ink hover:bg-gold/25"
                >
                  Voice: Add special
                </button>
                <button
                  type="button"
                  onClick={() => processVoiceTranscript('Make my coffee a Davara set')}
                  className="cursor-pointer rounded-md border border-brass/70 bg-slip px-2 py-1 font-semibold text-ink hover:bg-gold/25"
                >
                  Voice: Davara set
                </button>
                <button
                  type="button"
                  onClick={() => processVoiceTranscript('Send final bill')}
                  className="cursor-pointer rounded-md border border-brass/70 bg-slip px-2 py-1 font-semibold text-ink hover:bg-gold/25"
                >
                  Voice: Send final bill
                </button>
                <button
                  type="button"
                  onClick={pushCartPast280}
                  className="cursor-pointer rounded-md border border-sage/60 bg-sage/15 px-2 py-1 font-semibold text-sage hover:bg-sage/25"
                >
                  Push cart past ₹280
                </button>
                <button
                  type="button"
                  onClick={dropItemLowStock}
                  className="cursor-pointer rounded-md border border-ink/20 bg-gold px-2 py-1 font-semibold text-ink"
                >
                  Low-stock: drop to 3
                </button>
                <button
                  type="button"
                  onClick={otherTableOrders}
                  className="cursor-pointer rounded-md border border-brass/70 bg-slip px-2 py-1 font-semibold text-ink hover:bg-gold/25"
                >
                  Another table orders…
                </button>
                <button
                  type="button"
                  onClick={sellOutItem}
                  className="cursor-pointer rounded-md border border-brass/70 bg-slip px-2 py-1 font-semibold text-ink hover:bg-gold/25"
                >
                  Sell out an item
                </button>
                <button
                  type="button"
                  onClick={fillCart4Plus}
                  className="cursor-pointer rounded-md border border-brass/70 bg-slip px-2 py-1 font-semibold text-ink hover:bg-gold/25"
                >
                  Fill cart with 4+ items
                </button>
                <button
                  type="button"
                  onClick={previewFinalBill}
                  className="cursor-pointer rounded-md border border-brass/70 bg-slip px-2 py-1 font-semibold text-ink hover:bg-gold/25"
                >
                  Preview final bill state
                </button>
                <button
                  type="button"
                  onClick={cycleLanguage}
                  className="cursor-pointer rounded-md border border-brass/70 bg-slip px-2 py-1 font-semibold text-ink hover:bg-gold/25"
                >
                  Cycle language
                </button>
                <button
                  type="button"
                  onClick={resetDemo}
                  className="cursor-pointer rounded-md border border-clay/60 bg-clay/15 px-2 py-1 font-bold text-clay hover:bg-clay/25"
                >
                  Reset demo
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Thin ticket-style DEMO tab pinned at very top (does not cover pill bar) */}
      <button
        type="button"
        aria-expanded={demoExpanded}
        onClick={() => setDemoExpanded(!demoExpanded)}
        className="pointer-events-auto inline-flex h-[20px] cursor-pointer items-center gap-1 rounded-b-md border-x border-b border-dashed border-brass bg-linen px-3 text-[10px] font-bold tracking-widest text-ink shadow-sm"
      >
        <span>DEMO</span>
        {demoExpanded ? (
          <ChevronUp className="h-3 w-3 text-brass" />
        ) : (
          <ChevronDown className="h-3 w-3 text-brass" />
        )}
      </button>
    </div>
  );
}
