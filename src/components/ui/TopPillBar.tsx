import { AnimatePresence, motion } from 'framer-motion';
import { Globe } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { LANGUAGE_LABELS, LanguageOption } from '../../data/i18n';
import { useStore } from '../../store/useStore';

const OPTIONS: LanguageOption[] = ['auto', 'hinglish', 'kn', 'ta'];

export function TopPillBar() {
  const language = useStore((s) => s.language);
  const detectedLocale = useStore((s) => s.detectedLocale);
  const setLanguage = useStore((s) => s.setLanguage);
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeLabel =
    language === 'auto' && detectedLocale !== 'en'
      ? `Auto • ${LANGUAGE_LABELS[detectedLocale].pill}`
      : LANGUAGE_LABELS[language].pill;

  return (
    <header className="relative z-20 flex items-center justify-between gap-2 pt-1">
      {/* Left pill: Table 04 • Servox Café */}
      <div className="tactile-slip inline-flex min-h-[38px] items-center gap-2 rounded-full border border-brass/80 px-3.5 py-1.5 text-[12px] font-semibold text-ink tabular-nums -rotate-[0.6deg]">
        <span className="h-2 w-2 rounded-full bg-sage" aria-hidden="true" />
        <span>Table 04 • Servox Café</span>
      </div>

      {/* Right pill: Language & Code-Mix Switcher */}
      <div ref={popoverRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label="Select language"
          className="tactile-slip inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-brass/80 px-3.5 py-1.5 text-[12px] font-semibold text-ink tabular-nums rotate-[0.7deg] transition-transform active:scale-95"
        >
          <Globe className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
          <span>{activeLabel}</span>
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              role="listbox"
              aria-label="Language options"
              initial={{ opacity: 0, y: -6, scale: 0.95, rotate: -2 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotate: -1.5 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="tactile-slip paper-curl-corner absolute right-0 top-12 z-40 w-40 rounded-xl border border-brass p-1.5 shadow-slip-lifted"
            >
              {OPTIONS.map((opt) => {
                const selected = language === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setLanguage(opt);
                      setOpen(false);
                    }}
                    className={clsx(
                      'flex min-h-[38px] w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] font-medium tabular-nums transition-colors',
                      selected
                        ? 'bg-gold/30 font-semibold text-ink'
                        : 'text-ink/80 hover:bg-linen'
                    )}
                  >
                    <span>{LANGUAGE_LABELS[opt].menuLabel}</span>
                    {selected && (
                      <span className="h-1.5 w-1.5 rounded-full bg-sage" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
