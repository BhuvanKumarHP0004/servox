import { motion } from 'framer-motion';
import { VoiceState } from '../../data/demoScript';
import { MicIcon, WaveformStopIcon } from '../common/Icons';
import { useReducedMotionPreference } from '../../hooks/useReducedMotion';

interface MicButtonProps {
  voiceState: VoiceState;
  onToggle: () => void;
}

export function MicButton({ voiceState, onToggle }: MicButtonProps) {
  const reducedMotion = useReducedMotionPreference();
  const isListening = voiceState === 'listening';
  const isProcessing = voiceState === 'processing';

  return (
    <motion.button
      layoutId="servoxVoiceOrb"
      type="button"
      onClick={onToggle}
      aria-label={isListening ? 'Stop listening' : 'Tap to speak'}
      whileTap={{ scale: 0.93 }}
      transition={{ type: 'spring', stiffness: 280, damping: 24 }}
      className="relative -mt-5 w-[78px] h-[78px] rounded-full flex items-center justify-center shadow-orb border-2 border-brass cursor-pointer shrink-0"
      style={{
        background:
          'radial-gradient(circle at 34% 30%, #F5A623 0%, #E85D24 62%, #C23B1E 100%)',
      }}
    >
      {/* Glossy highlight arc */}
      <span
        aria-hidden="true"
        className="absolute top-1.5 left-3 right-3 h-5 rounded-full bg-diner-paper-raised/30 blur-[1px] pointer-events-none"
      />

      {/* Idle soft breathing glow */}
      {voiceState === 'idle' && !reducedMotion && (
        <motion.span
          aria-hidden="true"
          animate={{ scale: [1, 1.14, 1], opacity: [0.35, 0, 0.35] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-full border-2 border-turmeric/70 pointer-events-none"
        />
      )}

      {/* Listening ripple rings */}
      {isListening && !reducedMotion && (
        <>
          <motion.span
            aria-hidden="true"
            animate={{ scale: [1, 1.45], opacity: [0.65, 0] }}
            transition={{ duration: 1.15, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border-2 border-turmeric pointer-events-none"
          />
          <motion.span
            aria-hidden="true"
            animate={{ scale: [1, 1.32], opacity: [0.55, 0] }}
            transition={{ duration: 1.15, delay: 0.45, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border-2 border-diner-diner-saffron pointer-events-none"
          />
        </>
      )}

      {/* Processing spinner arc */}
      {isProcessing && !reducedMotion && (
        <motion.span
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="absolute -inset-1 rounded-full border-2 border-transparent border-t-turmeric border-r-turmeric/60 pointer-events-none"
        />
      )}

      <span className="relative z-10 text-diner-paper">
        {isListening ? (
          <WaveformStopIcon className="w-7 h-7" />
        ) : (
          <MicIcon className="w-7 h-7" />
        )}
      </span>
    </motion.button>
  );
}
