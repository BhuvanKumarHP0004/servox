import { AnimatePresence, motion } from 'framer-motion';
import { LOCALIZED_COPY, LanguageMode, VoiceState } from '../../data/demoScript';

interface PromptChipsProps {
  language: LanguageMode;
  voiceState: VoiceState;
  onSelectScenario: (scenarioId: string) => void;
}

const SLIP_ROTATIONS = ['-rotate-[1.5deg]', 'rotate-[1deg]', '-rotate-[0.5deg]'];

export function PromptChips({
  language,
  voiceState,
  onSelectScenario,
}: PromptChipsProps) {
  const chips = LOCALIZED_COPY[language].chips;
  const visible = voiceState === 'idle';

  return (
    <div className="w-full min-h-[76px] flex items-center justify-center px-3">
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="flex flex-wrap items-center justify-center gap-2 max-w-[380px]"
          >
            {chips.map((chip, idx) => (
              <motion.button
                key={chip.scenarioId + chip.label}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectScenario(chip.scenarioId)}
                className={`min-h-[36px] px-3 py-1.5 bg-diner-paper-raised border border-brass/35 shadow-paper text-[11.5px] font-medium text-ink/85 hover:border-diner-diner-saffron/55 transition-colors paper-cut-c ${
                  SLIP_ROTATIONS[idx % SLIP_ROTATIONS.length]
                }`}
              >
                {chip.label}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
