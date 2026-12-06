import { MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DemoTriggerPanel } from './components/DemoTriggerPanel';
import { SiteHeader } from './components/SiteHeader';
import { TableGrid } from './components/TableGrid';
import { ToastStack } from './components/Toast';
import { ZONES } from './data/seedTables';
import { useWaiterHub } from './hooks/useWaiterHub';
import type { Zone } from './types';

function NarrowScreenNotice() {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-alabaster px-6 py-10 text-tamarind lg:hidden">
      <div className="waiter-canvas-grain" aria-hidden="true" />
      <div className="waiter-canvas-fibres" aria-hidden="true" />
      <div className="waiter-canvas-vignette" aria-hidden="true" />
      <div className="relative z-10 max-w-md rounded-[20px] border border-brass bg-paper p-2 shadow-[0_12px_28px_-8px_rgba(30,22,18,0.16)]">
        <div className="rounded-[14px] border border-brass/65 px-7 py-9 text-center">
          <p className="fraunces-optical text-[20px] italic leading-relaxed text-tamarind">
            Servox Waiter Hub is built for desktop and large-tablet screens. Please widen your window.
          </p>
        </div>
      </div>
    </div>
  );
}

function WaiterHubShell() {
  const {
    tables,
    nowMs,
    alertCount,
    toasts,
    highlightedTableId,
    markCollected,
    markPaid,
    triggerMockKitchenDone,
    triggerMockCashierBill,
    triggerMockVoiceOrder,
    resetAll,
    dismissToast,
    highlightTable,
  } = useWaiterHub();

  const [activeZone, setActiveZone] = useState<Zone>('indoor-a');
  const scrollLockRef = useRef<number | null>(null);

  const zoneAlertCounts = useMemo<Record<Zone, number>>(() => {
    const counts: Record<Zone, number> = { 'indoor-a': 0, out: 0, terrace: 0 };
    tables.forEach((t) => {
      if (t.state === 'collect' || t.state === 'bill') counts[t.zone] += 1;
    });
    return counts;
  }, [tables]);

  useEffect(() => {
    const sections = ZONES.map((z) => document.getElementById(z.sectionId)).filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (scrollLockRef.current !== null) return;
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const zoneAttr = visible[0].target.getAttribute('data-zone-section') as Zone | null;
          if (zoneAttr) setActiveZone(zoneAttr);
        }
      },
      { rootMargin: '-120px 0px -45% 0px', threshold: [0.15, 0.4, 0.7] }
    );
    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (scrollLockRef.current !== null) window.clearTimeout(scrollLockRef.current);
    };
  }, []);

  const handleSelectZone = useCallback((zone: Zone) => {
    setActiveZone(zone);
    if (scrollLockRef.current !== null) window.clearTimeout(scrollLockRef.current);
    scrollLockRef.current = window.setTimeout(() => {
      scrollLockRef.current = null;
    }, 650);
    const meta = ZONES.find((z) => z.id === zone);
    if (!meta) return;
    document.getElementById(meta.sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleGoToTable = useCallback(
    (tableId: number, toastId: string) => {
      dismissToast(toastId);
      const targetTable = tables.find((t) => t.id === tableId);
      if (targetTable) setActiveZone(targetTable.zone);
      const el = document.getElementById(`table-box-${tableId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus({ preventScroll: true });
      }
      highlightTable(tableId);
    },
    [dismissToast, highlightTable, tables]
  );

  return (
    <>
      <NarrowScreenNotice />
      <div className="relative hidden min-h-screen flex-col bg-alabaster text-tamarind lg:flex">
        <a
          href="#waiter-main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-tamarind focus:px-4 focus:py-2 focus:text-[14px] focus:font-bold focus:text-alabaster"
        >
          Skip to table grid
        </a>

        <div className="waiter-canvas-grain" aria-hidden="true" />
        <div className="waiter-canvas-fibres" aria-hidden="true" />
        <div className="waiter-canvas-vignette" aria-hidden="true" />

        <SiteHeader activeZone={activeZone} zoneAlertCounts={zoneAlertCounts} alertCount={alertCount} onSelectZone={handleSelectZone} />
        <ToastStack toasts={toasts} onGoToTable={handleGoToTable} onDismiss={dismissToast} />

        <main id="waiter-main" className="relative z-10 flex-1 pb-[120px] pt-7 xl:pt-8">
          <div className="mx-auto max-w-[1840px] px-8 xl:px-12">
            <TableGrid
              tables={tables}
              nowMs={nowMs}
              highlightedTableId={highlightedTableId}
              onMarkCollected={markCollected}
              onMarkPaid={markPaid}
            />
          </div>
        </main>

        <footer className="relative z-10 pb-8 pt-2">
          <div className="mx-auto max-w-[1840px] px-8 xl:px-12">
            <p className="text-center text-[14px] font-semibold text-tamarind/70">Tab or arrow keys to move • Enter to confirm</p>
          </div>
        </footer>

        <DemoTriggerPanel
          onKitchenDone={triggerMockKitchenDone}
          onCashierBill={triggerMockCashierBill}
          onVoiceOrder={triggerMockVoiceOrder}
          onResetAll={resetAll}
        />
      </div>
    </>
  );
}

export function WaiterApp() {
  return (
    <MotionConfig reducedMotion="user">
      <WaiterHubShell />
    </MotionConfig>
  );
}
