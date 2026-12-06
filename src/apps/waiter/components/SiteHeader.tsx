import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotionPreference } from '../../../hooks/useReducedMotion';
import { formatClockHHMM } from '../lib/format';
import { SPRING_BUTTON } from '../lib/motion';
import type { Zone } from '../types';
import { TicketTickIcon } from './icons';
import { ZoneSwitcher } from './ZoneSwitcher';

function LiveClock() {
  const [timeMs, setTimeMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setTimeMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <time dateTime={new Date(timeMs).toISOString()} aria-label="Current time" className="tabular-nums-strict inline-flex min-h-[36px] items-center rounded-full border border-paper-edge bg-alabaster px-3 py-1 text-[15px] font-bold text-tamarind">
      {formatClockHHMM(timeMs)}
    </time>
  );
}

export function SiteHeader({
  activeZone,
  zoneAlertCounts,
  alertCount,
  onSelectZone,
}: {
  activeZone: Zone;
  zoneAlertCounts: Record<Zone, number>;
  alertCount: number;
  onSelectZone: (zone: Zone) => void;
}) {
  const reducedMotion = useReducedMotionPreference();
  const prevCountRef = useRef(alertCount);
  const [increasePulseKey, setIncreasePulseKey] = useState(0);

  useEffect(() => {
    if (alertCount > prevCountRef.current) setIncreasePulseKey((k) => k + 1);
    prevCountRef.current = alertCount;
  }, [alertCount]);

  return (
    <header className="sticky top-0 z-40 w-full bg-paper shadow-[0_6px_16px_-6px_rgba(30,22,18,0.12)]">
      <div aria-hidden="true" className="brass-clip-strip relative h-[8px] w-full">
        <span className="absolute left-10 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-tamarind/70 ring-1 ring-alabaster/45" />
        <span className="absolute right-10 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-tamarind/70 ring-1 ring-alabaster/45" />
      </div>

      <div className="mx-auto max-w-[1840px] px-8 py-2.5 xl:px-12">
        <div className="flex items-center justify-between gap-2.5 xl:gap-4">
          <div className="flex items-center gap-2 xl:gap-3">
            <h1 className="fraunces-optical whitespace-nowrap text-[25px] font-bold leading-none tracking-tight text-tamarind xl:text-[34px]">
              Servox • Waiter Hub
            </h1>
            <div className="inline-flex items-center gap-2 rounded-full border border-paper-edge bg-alabaster px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,253,249,0.9)]">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brass ring-1 ring-tamarind/20" />
              <span className="whitespace-nowrap text-[14px] font-bold text-tamarind">Rohan • Section A</span>
            </div>
            <LiveClock />
          </div>

          <div className="flex items-center justify-center">
            <ZoneSwitcher activeZone={activeZone} zoneAlertCounts={zoneAlertCounts} onSelectZone={onSelectZone} />
          </div>

          <div className="flex items-center">
            <motion.div
              key={`alert-pulse-${increasePulseKey}`}
              initial={reducedMotion || increasePulseKey === 0 ? false : { scale: 1.12 }}
              animate={{ scale: 1 }}
              transition={SPRING_BUTTON}
              title="Tables needing action"
              aria-live="polite"
              aria-atomic="true"
              aria-label={`${alertCount} ${alertCount === 1 ? 'table' : 'tables'} needing action`}
              className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-full border-2 px-4 py-1.5 transition-colors ${
                alertCount > 0 ? 'border-indigo-kot bg-indigo-wash text-tamarind shadow-[0_2px_8px_rgba(59,82,162,0.16)]' : 'border-paper-edge bg-alabaster text-tamarind/70'
              }`}
            >
              <TicketTickIcon className={`h-5 w-5 shrink-0 ${alertCount > 0 ? 'text-indigo-kot' : 'text-tamarind/70'}`} />
              <span className="whitespace-nowrap text-[14px] font-extrabold">Alerts</span>
              <span className="relative inline-flex h-6 min-w-[26px] items-center justify-center overflow-hidden rounded-full bg-tamarind/10 px-2">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={alertCount}
                    initial={reducedMotion ? { opacity: 0 } : { y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reducedMotion ? { opacity: 0 } : { y: -12, opacity: 0 }}
                    transition={SPRING_BUTTON}
                    className="tabular-nums-strict text-[15px] font-extrabold leading-none text-tamarind"
                  >
                    {alertCount}
                  </motion.span>
                </AnimatePresence>
              </span>
            </motion.div>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="w-full">
        <div className="h-[1px] w-full bg-brass" />
        <div className="h-[3px] w-full bg-paper" />
        <div className="h-[1px] w-full bg-brass" />
      </div>
    </header>
  );
}
