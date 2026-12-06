import clsx from 'clsx';
import { PROMPT_CHIPS } from '../../data/i18n';
import { useStore } from '../../store/useStore';

const TILTS = ['-rotate-[1deg]', 'rotate-[1deg]', '-rotate-[0.7deg]', 'rotate-[1.2deg]'];

export function PromptChips() {
  const detectedLocale = useStore((s) => s.detectedLocale);
  const processVoiceTranscript = useStore((s) => s.processVoiceTranscript);
  const chips = PROMPT_CHIPS[detectedLocale] ?? PROMPT_CHIPS.en;

  return (
    <div
      role="group"
      aria-label="Suggested voice prompts"
      className="mx-auto flex w-full max-w-[360px] flex-wrap items-center justify-center gap-1.5 px-1"
    >
      {chips.map((chip, idx) => (
        <button
          key={chip.id}
          type="button"
          onClick={() => processVoiceTranscript(chip.spoken)}
          className={clsx(
            'tactile-slip min-h-[44px] sm:min-h-[38px] cursor-pointer rounded-full border border-brass/75 px-3 py-1.5 text-[12px] font-medium text-ink/90 tabular-nums transition-transform hover:-translate-y-0.5 active:scale-95',
            TILTS[idx % TILTS.length]
          )}
        >
          {chip.label}
        </button>
      ))}
    </div>
  );
}
