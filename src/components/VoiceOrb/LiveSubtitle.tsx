import { motion } from 'framer-motion';
import { LOCALIZED_COPY, LanguageMode, VoiceState } from '../../data/demoScript';

interface LiveSubtitleProps {
  language: LanguageMode;
  voiceState: VoiceState;
  transcript: string;
  spokenReply: string | null;
}

export function LiveSubtitle({
  language,
  voiceState,
  transcript,
  spokenReply,
}: LiveSubtitleProps) {
  const placeholder = LOCALIZED_COPY[language].subtitlePlaceholder;
  const displayReply = voiceState === 'speaking' || (voiceState === 'idle' && spokenReply);

  const text = displayReply && spokenReply ? spokenReply : transcript;
  const words = text ? text.split(' ') : [];

  return (
    <div
      aria-live="polite"
      className="w-full max-w-[330px] min-h-[44px] max-h-[48px] overflow-hidden text-center px-3 subtitle-fade-mask"
    >
      {words.length === 0 ? (
        <p className="font-sans font-medium text-sm leading-snug text-ink/55 line-clamp-2">
          {placeholder}
        </p>
      ) : (
        <p className="font-sans font-medium text-[15px] leading-snug text-ink/85 line-clamp-2">
          {words.map((word, idx) => (
            <motion.span
              key={`${word}-${idx}-${text.slice(0, 12)}`}
              initial={{ opacity: 0, color: '#E85D24' }}
              animate={{ opacity: 1, color: '#1E1612' }}
              transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block mr-1"
            >
              {word}
            </motion.span>
          ))}
          {voiceState === 'listening' && (
            <motion.span
              aria-hidden="true"
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 0.9, repeat: Infinity }}
              className="inline-block w-[2px] h-4 bg-turmeric align-middle ml-0.5 rounded-full"
            />
          )}
        </p>
      )}
    </div>
  );
}
