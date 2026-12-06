import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotionPreference } from '../../../hooks/useReducedMotion';
import { formatTimeClock } from '../data/kdsData';
import { MicrophoneIcon } from './Icons';

interface TopCommandBarProps {
  orderingCount: number;
  placedCount: number;
  totalTables: number;
  allTablesBusy: boolean;
  onNewVoiceOrder: () => void;
}

function LiveClockCapsule() {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      aria-label="Current kitchen clock"
      className="inline-flex items-center gap-2 rounded-full border border-brass bg-linen px-3.5 py-1.5 shadow-[inset_0_1px_3px_rgba(30,22,18,0.12)]"
    >
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-cardamom" />
      <time dateTime={new Date(now).toISOString()} className="tabular-nums-strict text-[15px] font-bold tracking-wide text-tamarind">
        {formatTimeClock(now)}
      </time>
    </div>
  );
}

function AnimatedCountPill({
  label,
  count,
  variant,
}: {
  label: string;
  count: number;
  variant: 'ordering' | 'placed' | 'all';
}) {
  const reducedMotion = useReducedMotionPreference();
  const prevCountRef = useRef(count);
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (prevCountRef.current !== count) {
      prevCountRef.current = count;
      setPulseKey((k) => k + 1);
    }
  }, [count]);

  const variantClasses =
    variant === 'ordering'
      ? 'bg-turmeric-wash border-2 border-turmeric text-tamarind'
      : variant === 'placed'
        ? 'bg-saffron-wash border-2 border-saffron text-tamarind'
        : 'bg-paper border-[1.5px] border-tamarind text-tamarind';

  return (
    <motion.div
      key={`pill-${pulseKey}`}
      initial={reducedMotion || pulseKey === 0 ? false : { scale: 1.08 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
      aria-live="polite"
      aria-atomic="true"
      className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 shadow-[0_2px_6px_rgba(30,22,18,0.06)] min-[1920px]:gap-2.5 min-[1920px]:px-4 ${variantClasses}`}
    >
      {variant === 'ordering' && (
        <span className="relative flex h-3 w-3 items-center justify-center" aria-hidden="true">
          {!reducedMotion && (
            <motion.span
              className="absolute inline-flex h-full w-full rounded-full bg-turmeric"
              animate={{ scale: [1, 1.85, 1], opacity: [0.7, 0, 0.7] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-turmeric ring-1 ring-tamarind/20" />
        </span>
      )}
      {variant === 'placed' && <span aria-hidden="true" className="inline-flex h-2.5 w-2.5 rounded-full bg-saffron" />}
      <span className="text-[14px] font-bold tracking-tight text-tamarind">{label}</span>
      <span className="relative inline-flex h-6 min-w-[26px] items-center justify-center overflow-hidden rounded-full bg-tamarind/10 px-2">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={count}
            initial={reducedMotion ? { opacity: 0 } : { y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { y: -14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="tabular-nums-strict text-[15px] font-extrabold leading-none text-tamarind"
          >
            {count}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.div>
  );
}

export function TopCommandBar({
  orderingCount,
  placedCount,
  totalTables,
  allTablesBusy,
  onNewVoiceOrder,
}: TopCommandBarProps) {
  const reducedMotion = useReducedMotionPreference();

  const TitleBlock = (
    <div className="flex flex-wrap items-center gap-2.5 min-[1920px]:gap-3">
      <h1 className="fraunces-optical whitespace-nowrap text-[23px] font-bold leading-tight tracking-tight text-tamarind min-[1920px]:text-[27px]">
        Servox Kitchen • Live KOT Queue
      </h1>
      <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-[6px] border border-brass bg-gradient-to-b from-brass-light/55 to-brass/25 px-2.5 py-0.5 text-[14px] font-extrabold uppercase tracking-[0.09em] text-tamarind shadow-[inset_0_1px_0_rgba(255,253,249,0.75)]">
        PASS 01
      </span>
      <LiveClockCapsule />
    </div>
  );

  const PillsBlock = (
    <div role="region" aria-label="Live queue summary" className="flex flex-wrap items-center gap-2 min-[1440px]:flex-nowrap min-[1920px]:gap-2.5">
      <AnimatedCountPill label="Ordering Now" count={orderingCount} variant="ordering" />
      <AnimatedCountPill label="Pending / Cooking" count={placedCount} variant="placed" />
      <AnimatedCountPill label="All Tables" count={totalTables} variant="all" />
    </div>
  );

  const VoiceOrderButton = (
    <div className="flex items-center gap-3">
      {allTablesBusy && (
        <span role="status" className="rounded-full border border-saffron/45 bg-saffron-wash px-3 py-1 text-[14px] font-bold text-tamarind">
          All tables busy
        </span>
      )}
      <button
        type="button"
        disabled={allTablesBusy}
        onClick={onNewVoiceOrder}
        aria-label={allTablesBusy ? 'New Voice Order unavailable — all tables busy' : 'Simulate New Voice Order (Keyboard shortcut N)'}
        className={`group relative inline-flex min-h-[52px] items-center gap-3 rounded-[12px] border-t px-5 py-2.5 text-[16px] font-bold transition-transform duration-100 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-saffron focus-visible:ring-offset-2 focus-visible:ring-offset-alabaster ${
          allTablesBusy
            ? 'cursor-not-allowed border-paper-edge bg-tamarind/40 text-alabaster/80 shadow-[0_3px_0_rgba(30,22,18,0.28)]'
            : 'cursor-pointer border-brass-light/55 bg-tamarind text-alabaster shadow-[0_4px_0_#6D4B19,0_8px_16px_-4px_rgba(30,22,18,0.3)] hover:bg-[#2A201B] active:translate-y-[3px] active:shadow-[0_1px_0_#6D4B19]'
        }`}
      >
        <span className="relative flex h-7 w-7 items-center justify-center">
          {!allTablesBusy && !reducedMotion && (
            <motion.span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-turmeric/40"
              animate={{ scale: [1, 1.38, 1], opacity: [0.55, 0.15, 0.55] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          <span className={`relative flex h-7 w-7 items-center justify-center rounded-full ${allTablesBusy ? 'bg-alabaster/15' : 'bg-turmeric text-tamarind'}`}>
            <MicrophoneIcon className="h-4 w-4" />
          </span>
        </span>
        <span>New Voice Order</span>
        <kbd
          className={`inline-flex min-w-[26px] items-center justify-center rounded-[6px] border px-2 py-0.5 font-sans text-[14px] font-extrabold leading-none ${
            allTablesBusy ? 'border-alabaster/25 bg-tamarind/20 text-alabaster/75' : 'border-brass-light/45 bg-alabaster/15 text-brass-light shadow-[inset_0_-1px_0_rgba(30,22,18,0.35)]'
          }`}
        >
          N
        </kbd>
      </button>
    </div>
  );

  return (
    <header className="sticky top-0 z-40 bg-alabaster shadow-[0_6px_18px_-6px_rgba(30,22,18,0.14)]">
      <div className="mx-auto max-w-[1840px] px-8 py-2.5 min-[1440px]:py-3 min-[1920px]:px-12">
        <div className="hidden items-center justify-between gap-3 min-[1440px]:flex min-[1920px]:gap-4">
          <div className="shrink-0">{TitleBlock}</div>
          <div className="flex items-center justify-center">{PillsBlock}</div>
          <div className="shrink-0">{VoiceOrderButton}</div>
        </div>
        <div className="flex flex-col gap-2 min-[1440px]:hidden">
          <div className="flex items-center justify-between gap-4">
            {TitleBlock}
            {VoiceOrderButton}
          </div>
          <div className="flex items-center justify-between">{PillsBlock}</div>
        </div>
      </div>
      <div aria-hidden="true" className="w-full">
        <div className="h-[1px] w-full bg-brass" />
        <div className="h-[3px] w-full bg-alabaster" />
        <div className="h-[1px] w-full bg-brass" />
      </div>
    </header>
  );
}
