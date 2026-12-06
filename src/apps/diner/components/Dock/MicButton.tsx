import { motion } from 'framer-motion';
import { NoiseProfileName } from '../../../../audio/proximityVoiceGate';
import { VoiceState } from '../../data/demoScript';
import { MicIcon, WaveformStopIcon } from '../common/Icons';
import { useReducedMotionPreference } from '../../hooks/useReducedMotion';

const NOISE_OPTIONS: Array<{ value: NoiseProfileName; label: string }> = [
  { value: 'normal', label: 'Normal' },
  { value: 'loud_venue', label: 'Loud' },
  { value: 'extreme', label: 'Extreme' },
];

interface MicButtonProps {
  voiceState: VoiceState;
  onToggle: () => void;
  noiseProfile?: NoiseProfileName;
  onSelectNoiseProfile?: (profile: NoiseProfileName) => void;
  isLiveCallActive?: boolean;
  onToggleLiveCall?: () => void;
}

export function MicButton({
  voiceState,
  onToggle,
  noiseProfile = 'loud_venue',
  onSelectNoiseProfile,
  isLiveCallActive = false,
  onToggleLiveCall,
}: MicButtonProps) {
  const reducedMotion = useReducedMotionPreference();
  const isListening = voiceState === 'listening';
  const isProcessing = voiceState === 'processing';

  return (
    <div className="flex flex-col items-center gap-1.5 shrink-0">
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
              className="absolute inset-0 rounded-full border-2 border-diner-saffron pointer-events-none"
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

      {onSelectNoiseProfile && (
        <div className="flex items-center gap-1">
          <div
            role="radiogroup"
            aria-label="Noise cancellation profile"
            className="inline-flex items-center p-0.5 rounded-full bg-diner-paper-raised/95 border border-brass/40 shadow-paper"
          >
            {NOISE_OPTIONS.map((opt) => {
              const active = noiseProfile === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectNoiseProfile(opt.value)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold leading-tight transition-colors ${
                    active
                      ? 'bg-turmeric/30 text-ink border border-brass/50'
                      : 'text-ink/60 hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {onToggleLiveCall && (
            <button
              type="button"
              onClick={onToggleLiveCall}
              aria-pressed={isLiveCallActive}
              aria-label={isLiveCallActive ? 'End live call' : 'Start live HeyKoala call'}
              className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold leading-tight border shadow-paper transition-colors ${
                isLiveCallActive
                  ? 'bg-diner-saffron text-diner-paper border-diner-saffron'
                  : 'bg-diner-paper-raised/95 text-ink/80 border-brass/40 hover:border-diner-saffron'
              }`}
            >
              {isLiveCallActive ? 'End' : 'Call'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
