import { AnimatePresence, motion } from 'framer-motion';
import { VoiceState } from '../../data/demoScript';
import { MicIcon, WaveformStopIcon } from '../common/Icons';
import { useReducedMotionPreference } from '../../hooks/useReducedMotion';

interface VoiceMedallionProps {
  voiceState: VoiceState;
  caption: string | null;
  onToggle: () => void;
}

export function VoiceMedallion({
  voiceState,
  caption,
  onToggle,
}: VoiceMedallionProps) {
  const reducedMotion = useReducedMotionPreference();
  const isListening = voiceState === 'listening';
  const isProcessing = voiceState === 'processing';

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2 pointer-events-none">
      {/* Live recognized phrase caption bubble */}
      <AnimatePresence>
        {caption && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="max-w-[230px] px-3 py-1.5 bg-diner-paper-raised border border-brass/50 shadow-paper paper-cut-c text-xs font-medium text-ink"
          >
            &ldquo;{caption}&rdquo;
          </motion.div>
        )}
      </AnimatePresence>

      {/* Docked Floating Brass Voice Medallion (shared layoutId with center MicButton) */}
      <motion.button
        layoutId="servoxVoiceOrb"
        type="button"
        onClick={onToggle}
        aria-label={isListening ? 'Stop voice filter' : 'Voice filter menu'}
        whileTap={{ scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="pointer-events-auto relative w-[56px] h-[56px] rounded-full flex items-center justify-center shadow-brass border-2 border-brass cursor-pointer"
        style={{
          background:
            'conic-gradient(from 200deg, #B8893B, #F5A623, #D9A74A, #9C6F27, #F5A623, #B8893B)',
        }}
      >
        {/* Inner saffron medallion core */}
        <span
          aria-hidden="true"
          className="absolute inset-[7px] rounded-full border border-ink/20"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, #F5A623 0%, #E85D24 72%, #C23B1E 100%)',
          }}
        />

        {/* Listening ripple */}
        {isListening && !reducedMotion && (
          <motion.span
            aria-hidden="true"
            animate={{ scale: [1, 1.48], opacity: [0.65, 0] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border-2 border-diner-diner-saffron pointer-events-none"
          />
        )}

        {/* Processing spin arc */}
        {isProcessing && !reducedMotion && (
          <motion.span
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="absolute -inset-1 rounded-full border-2 border-transparent border-t-diner-saffron pointer-events-none"
          />
        )}

        <span className="relative z-10 text-diner-paper">
          {isListening ? (
            <WaveformStopIcon className="w-5 h-5" />
          ) : (
            <MicIcon className="w-5 h-5" />
          )}
        </span>
      </motion.button>
    </div>
  );
}
