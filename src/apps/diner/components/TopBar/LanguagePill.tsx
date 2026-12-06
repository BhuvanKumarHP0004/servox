import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LANGUAGE_META, LanguageMode } from '../../data/demoScript';
import { useServox } from '../../store/useServox';

const MODES: LanguageMode[] = ['auto', 'en', 'hinglish', 'kn', 'ta'];
const AUTO_CYCLE = ['EN', 'Hinglish', 'ಕನ್ನಡ', 'தமிழ்'];

export function LanguagePill() {
  const { state, dispatch } = useServox();
  const [expanded, setExpanded] = useState(false);
  const [cycleIdx, setCycleIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [expanded]);

  // Subtle cycling of detected languages when in Auto mode and idle
  useEffect(() => {
    if (state.language !== 'auto' || state.voiceState !== 'idle') return;
    const id = window.setInterval(() => {
      setCycleIdx((i) => (i + 1) % AUTO_CYCLE.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [state.language, state.voiceState]);

  const activeAutoDisplay =
    state.voiceState === 'idle' ? AUTO_CYCLE[cycleIdx] : state.detectedAutoLang;

  return (
    <div ref={containerRef} className="relative z-30 flex justify-end">
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="bg-diner-paper-raised border border-brass/40 shadow-paper paper-cut-b rotate-[0.6deg] overflow-hidden"
      >
        {!expanded ? (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-expanded={expanded}
            aria-label="Switch language mode"
            className="min-h-[44px] px-3.5 py-2 flex items-center gap-1.5 text-xs font-semibold text-ink whitespace-nowrap"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-brass" aria-hidden="true" />
            {state.language === 'auto' ? (
              <span className="inline-flex items-center gap-1">
                <span>Auto</span>
                <span className="text-brass">•</span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={activeAutoDisplay}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.22 }}
                    className="text-diner-diner-saffron font-semibold"
                  >
                    {activeAutoDisplay}
                  </motion.span>
                </AnimatePresence>
              </span>
            ) : (
              <span>{LANGUAGE_META[state.language].label}</span>
            )}
          </button>
        ) : (
          <div
            role="radiogroup"
            aria-label="Select menu language"
            className="flex items-center gap-1 p-1 max-w-[90vw] overflow-x-auto no-scrollbar"
          >
            {MODES.map((mode) => {
              const active = state.language === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    dispatch({ type: 'SET_LANGUAGE', language: mode });
                    setExpanded(false);
                  }}
                  className={`relative min-h-[38px] px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
                    active ? 'text-ink' : 'text-ink/70 hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="langActivePill"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-xl bg-turmeric/25 border-b-2 border-brass"
                    />
                  )}
                  <span className="relative z-10">{LANGUAGE_META[mode].short}</span>
                </button>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}
