import { motion } from 'framer-motion';
import { t } from '../../data/i18n';
import { formatINR } from '../../lib/format';
import { calculateCartPricing } from '../../lib/pricing';
import { useStore } from '../../store/useStore';
import { HandMicMark, LedgerMark } from '../ui/CustomMarks';
import { useVoiceMic } from '../voice/useVoiceMic';

export function BottomDock() {
  const cart = useStore((s) => s.cart);
  const menu = useStore((s) => s.menu);
  const detectedLocale = useStore((s) => s.detectedLocale);
  const setMenuOpen = useStore((s) => s.setMenuOpen);
  const setBillOpen = useStore((s) => s.setBillOpen);
  const requestFinalBill = useStore((s) => s.requestFinalBill);
  const { voiceState, startListening, stopListening, toggleListening } = useVoiceMic();

  const summary = calculateCartPricing(cart, menu);
  const isListening = voiceState === 'listening';

  return (
    <footer
      className="relative z-20 flex items-end justify-between gap-2 pb-1"
      style={{ paddingBottom: 'max(4px, env(safe-area-inset-bottom))' }}
    >
      {/* Left: Folded Paper Tab — Browse Visual Menu */}
      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        className="folded-paper-tab tactile-slip relative flex min-h-[54px] max-w-[132px] cursor-pointer items-center gap-1.5 rounded-bl-xl rounded-tl-xl border border-brass/80 bg-slip px-3 py-2 text-left text-ink shadow-slip -rotate-[1.4deg] transition-transform hover:-translate-y-0.5 active:scale-95"
      >
        {/* Folded corner flap */}
        <span
          aria-hidden="true"
          className="folded-paper-flap absolute right-0 top-0 h-[14px] w-[14px] bg-brass/30"
        />
        <LedgerMark />
        <span className="text-[11px] sm:text-[12px] font-bold leading-tight">
          {t('browseMenu', detectedLocale)}
        </span>
      </button>

      {/* Center: Prominent Terracotta/Brass Voice Mic Orb (tap or hold) */}
      <div className="relative flex flex-col items-center">
        <motion.button
          type="button"
          onClick={toggleListening}
          onPointerDown={(e) => {
            // Long-press push-to-talk support without interfering with quick tap
            const el = e.currentTarget;
            const timer = window.setTimeout(() => {
              el.dataset.ptt = '1';
              if (useStore.getState().voiceState !== 'listening') {
                void startListening();
              }
            }, 260);
            el.dataset.pttTimer = String(timer);
          }}
          onPointerUp={(e) => {
            const el = e.currentTarget;
            if (el.dataset.pttTimer) {
              window.clearTimeout(Number(el.dataset.pttTimer));
              delete el.dataset.pttTimer;
            }
            if (el.dataset.ptt === '1') {
              delete el.dataset.ptt;
              stopListening();
            }
          }}
          onPointerCancel={(e) => {
            const el = e.currentTarget;
            if (el.dataset.pttTimer) {
              window.clearTimeout(Number(el.dataset.pttTimer));
              delete el.dataset.pttTimer;
            }
            delete el.dataset.ptt;
          }}
          aria-label={isListening ? 'Stop voice listening' : 'Tap or hold to speak'}
          aria-pressed={isListening}
          whileTap={{ scale: 0.93 }}
          className="relative flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border-2 border-brass bg-clay shadow-slip-lifted transition-transform"
        >
          {isListening && (
            <span
              aria-hidden="true"
              className="absolute -inset-1.5 rounded-full border-2 border-gold"
            />
          )}
          <HandMicMark stroke="#FFFDF9" />
        </motion.button>
      </div>

      {/* Right: Perforated Ticket Stub — Your Plate & Bill + Request Final Bill */}
      <div className="perforated-stub tactile-slip relative flex min-h-[54px] max-w-[144px] flex-col justify-center rounded-r-md border border-brass/75 bg-slip px-3 py-1.5 rotate-[1.2deg] shadow-slip">
        <button
          type="button"
          onClick={() => setBillOpen(true)}
          className="flex w-full cursor-pointer items-center justify-between gap-1 text-left"
        >
          <span className="text-[10px] font-semibold uppercase tracking-wide text-ink/70">
            {summary.totalItemsCount > 0
              ? `${summary.totalItemsCount} on plate`
              : t('plateAndBill', detectedLocale)}
          </span>
          <motion.span
            key={summary.grandTotal}
            initial={{ scale: 1.12 }}
            animate={{ scale: 1 }}
            className="text-[13px] font-bold text-ink tabular-nums"
          >
            {formatINR(summary.grandTotal)}
          </motion.span>
        </button>

        {/* Dashed tear line */}
        <div className="my-1 border-t border-dashed border-brass/70" />

        <button
          type="button"
          onClick={requestFinalBill}
          className="w-full cursor-pointer text-left text-[10px] font-bold text-clay hover:underline"
        >
          {t('requestFinalBill', detectedLocale)} →
        </button>
      </div>
    </footer>
  );
}
