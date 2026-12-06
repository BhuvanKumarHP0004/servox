import { motion } from 'framer-motion';
import { t } from '../../data/i18n';
import { useStore } from '../../store/useStore';

export function LiveSubtitle() {
  const voiceState = useStore((s) => s.voiceState);
  const detectedLocale = useStore((s) => s.detectedLocale);
  const userTranscript = useStore((s) => s.userTranscript);
  const agentReplyFull = useStore((s) => s.agentReplyFull);
  const agentReplyVisibleWords = useStore((s) => s.agentReplyVisibleWords);
  const contextualChip = useStore((s) => s.contextualChip);
  const addItem = useStore((s) => s.addItem);

  const words = agentReplyFull.trim().split(/\s+/);
  const visibleReply = words.slice(0, agentReplyVisibleWords).join(' ');
  const isStreaming = voiceState === 'speaking' && agentReplyVisibleWords < words.length;

  const statusHeading =
    voiceState === 'listening'
      ? t('listening', detectedLocale)
      : voiceState === 'thinking'
        ? t('thinking', detectedLocale)
        : visibleReply;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="mx-auto flex w-full max-w-[330px] flex-col items-center text-center px-2"
    >
      {userTranscript && (
        <p className="mb-1 text-[12px] font-medium tracking-tight text-ink/60 tabular-nums line-clamp-1">
          “{userTranscript}”
        </p>
      )}

      <p className="font-display-serif italic text-[17px] sm:text-[18px] leading-[1.3] text-ink min-h-[44px] flex items-center justify-center flex-wrap gap-x-1">
        <span>{statusHeading}</span>
        {(isStreaming || voiceState === 'listening' || voiceState === 'thinking') && (
          <motion.span
            aria-hidden="true"
            animate={{ opacity: [1, 0.15, 1] }}
            transition={{ duration: 0.8, repeat: Infinity }}
            className="inline-block h-4 w-[2.5px] rounded-full bg-gold align-middle"
          />
        )}
      </p>

      {contextualChip && voiceState !== 'listening' && voiceState !== 'thinking' && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 4, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          onClick={() => addItem(contextualChip.itemId)}
          className="mt-1.5 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-brass bg-gold px-3.5 py-1 text-[13px] font-semibold text-ink shadow-slip transition-transform active:scale-95"
        >
          <span>+ {contextualChip.label}</span>
        </motion.button>
      )}
    </div>
  );
}
