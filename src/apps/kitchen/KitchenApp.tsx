import { LayoutGroup, MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { BrassCornerOrnament, BrassPassRail } from './components/BrassHardware';
import { TicketCard } from './components/TicketCard';
import { TopCommandBar } from './components/TopCommandBar';
import { useKitchenQueue } from './hooks/useKitchenQueue';

const BASE_TITLE = 'Servox Kitchen • Live KOT Queue';

function NarrowScreenNotice() {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-alabaster px-6 py-10 text-tamarind lg:hidden">
      <div className="kds-paper-grain" aria-hidden="true" />
      <div className="kds-vignette" aria-hidden="true" />
      <div className="relative z-10 max-w-md border border-brass bg-paper p-2 shadow-[0_12px_28px_-8px_rgba(30,22,18,0.16)]">
        <div className="border border-brass px-7 py-9 text-center">
          <p className="fraunces-optical text-[20px] italic leading-relaxed text-tamarind">
            Servox Kitchen Dashboard is built for laptop and desktop screens. Please widen your window.
          </p>
        </div>
      </div>
    </div>
  );
}

function KitchenDashboard() {
  const {
    tables,
    orderingCount,
    placedCount,
    totalTables,
    allTablesBusy,
    startNewVoiceOrder,
    markFinished,
  } = useKitchenQueue();

  const isFourColumn = useMediaQuery('(min-width: 1280px)');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const gridContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setNowMs(Date.now());
  }, [placedCount]);

  useEffect(() => {
    document.title = placedCount > 0 ? `(${placedCount}) ${BASE_TITLE}` : BASE_TITLE;
  }, [placedCount]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== 'n' && e.key !== 'N') return;
      if (window.innerWidth < 1024) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      startNewVoiceOrder();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [startNewVoiceOrder]);

  const handleTicketKeyNavigate = useCallback(
    (currentIndex: number, key: string) => {
      const cols = isFourColumn ? 4 : 3;
      const total = tables.length;
      let nextIndex = currentIndex;
      if (key === 'ArrowRight') nextIndex = (currentIndex + 1) % total;
      else if (key === 'ArrowLeft') nextIndex = (currentIndex - 1 + total) % total;
      else if (key === 'ArrowDown' && currentIndex + cols < total) nextIndex = currentIndex + cols;
      else if (key === 'ArrowUp' && currentIndex - cols >= 0) nextIndex = currentIndex - cols;

      if (nextIndex !== currentIndex && gridContainerRef.current) {
        gridContainerRef.current.querySelector<HTMLElement>(`[data-ticket-index="${nextIndex}"]`)?.focus();
      }
    },
    [isFourColumn, tables.length]
  );

  const ticketRows = useMemo(() => {
    const perRow = isFourColumn ? 4 : 3;
    const rows: Array<{ rowIndex: number; startIndex: number; items: typeof tables }> = [];
    for (let i = 0; i < tables.length; i += perRow) {
      rows.push({ rowIndex: Math.floor(i / perRow), startIndex: i, items: tables.slice(i, i + perRow) });
    }
    return rows;
  }, [isFourColumn, tables]);

  return (
    <>
      <NarrowScreenNotice />
      <div className="relative hidden min-h-screen flex-col bg-alabaster text-tamarind lg:flex">
        <div className="kds-paper-grain" aria-hidden="true" />
        <div className="kds-vignette" aria-hidden="true" />

        <TopCommandBar
          orderingCount={orderingCount}
          placedCount={placedCount}
          totalTables={totalTables}
          allTablesBusy={allTablesBusy}
          onNewVoiceOrder={startNewVoiceOrder}
        />

        <main className="relative z-10 flex-1 py-6 xl:py-8">
          <div className="mx-auto max-w-[1840px] px-8 xl:px-12">
            <div className="relative border border-brass bg-linen/45 p-[3px]">
              <BrassCornerOrnament position="tl" />
              <BrassCornerOrnament position="tr" />
              <BrassCornerOrnament position="bl" />
              <BrassCornerOrnament position="br" />
              <div className="border border-brass px-6 pb-8 pt-6 xl:px-8 xl:pb-10 xl:pt-7">
                <section aria-label="Kitchen Order Ticket Pass">
                  <LayoutGroup>
                    <div ref={gridContainerRef} className="flex flex-col gap-9 min-[1920px]:gap-11">
                      {ticketRows.map((row) => (
                        <div key={`pass-row-${row.rowIndex}-${isFourColumn ? 4 : 3}`} className="relative pt-[26px]">
                          <BrassPassRail />
                          <div className={`relative z-10 grid items-stretch gap-7 min-[1920px]:gap-8 ${isFourColumn ? 'grid-cols-4' : 'grid-cols-3'}`}>
                            {row.items.map((ticket, offset) => (
                              <TicketCard
                                key={ticket.tableNumber}
                                ticket={ticket}
                                index={row.startIndex + offset}
                                nowMs={nowMs}
                                onMarkFinished={markFinished}
                                onKeyNavigate={handleTicketKeyNavigate}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </LayoutGroup>
                </section>
              </div>
            </div>
          </div>
        </main>

        <footer className="relative z-10 pb-6 pt-1">
          <div className="mx-auto max-w-[1840px] px-8 xl:px-12">
            <div className="flex items-center justify-center rounded-full border border-paper-edge bg-paper/85 px-6 py-2.5 text-center shadow-[0_2px_6px_rgba(30,22,18,0.05)]">
              <p className="text-[14px] font-semibold tracking-wide text-tamarind/70">
                N for new voice order • Tab or arrow keys to move • Enter to mark finished
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}

export function KitchenApp() {
  return (
    <MotionConfig reducedMotion="user">
      <KitchenDashboard />
    </MotionConfig>
  );
}
