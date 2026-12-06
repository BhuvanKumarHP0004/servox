import { AnimatePresence, motion } from 'framer-motion';
import { t } from '../../data/i18n';
import { useStore } from '../../store/useStore';
import { FluidOrb } from './FluidOrb';
import { useVoiceMic } from './useVoiceMic';

/**
 * Floating brass voice medallion docked at the bottom-right of Screen 2 (Visual Menu)
 * via shared layoutId="voice-orb", staying live with a compact one-line subtitle bubble.
 */
export function VoiceMedallion() {
  const voiceState = useStore((s) => s.voiceState);
  const voiceAmplitude = useStore((s) => s.voiceAmplitude);
  const detectedLocale = useStore((s) => s.detectedLocale);
  const agentReplyFull = useStore((s) => s.agentReplyFull);
  const agentReplyVisibleWords = useStore((s) => s.agentReplyVisibleWords);
  const userTranscript = useStore((s) => s.userTranscript);
  const { toggleListening } = useVoiceMic();

  const words = agentReplyFull.trim().split(/\s+/);
  const bubbleText =
    voiceState === 'listening'
      ? userTranscript || t('listening', detectedLocale)
      : voiceState === 'thinking'
        ? t('thinking', detectedLocale)
        : words.slice(0, agentReplyVisibleWords).join(' ');

  const showBubble =
    voiceState !== 'idle' || Boolean(userTranscript) || agentReplyFull !== t('greeting', detectedLocale);

  return (
    <div className="pointer-events-none fixed bottom-5 right-4 z-50 flex flex-col items-end gap-2">
      <AnimatePresence>
        {showBubble && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            aria-live="polite"
            className="tactile-slip pointer-events-auto max-w-[240px] rounded-xl border border-brass px-3 py-1.5 text-[12px] text-ink shadow-slip"
          >
            <p className="font-display-serif italic line-clamp-2 leading-snug">
              {bubbleText}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-auto relative flex h-[74px] w-[74px] items-center justify-center rounded-full border-2 border-brass bg-slip shadow-slip-lifted">
        <FluidOrb
          voiceState={voiceState}
          amplitude={voiceAmplitude}
          size={66}
          compact
          layoutId="voice-orb"
          onClick={toggleListening}
        />
      </div>
    </div>
  );
}
