import { MotionConfig } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { CommandRibbon } from './components/CommandRibbon';
import { ReceiptInspector } from './components/ReceiptInspector';
import { TableGrid } from './components/TableGrid';
import { ToastStack } from './components/Toast';
import { useBillingDesk } from './hooks/useBillingDesk';

function NarrowScreenNotice() {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-alabaster px-6 py-10 text-tamarind lg:hidden">
      <div className="ledger-canvas-grain" aria-hidden="true" />
      <div className="ledger-canvas-vignette" aria-hidden="true" />

      <div className="relative z-10 max-w-md rounded-[20px] border border-brass bg-cream p-2 shadow-[0_12px_28px_-8px_rgba(30,22,18,0.16)]">
        <div className="rounded-[14px] border border-brass/65 px-7 py-9 text-center">
          <p className="fraunces-optical text-[20px] italic leading-relaxed text-tamarind">
            Servox Cashier Desk is built for laptop and desktop screens. Please
            widen your window.
          </p>
        </div>
      </div>
    </div>
  );
}

function CashierDeskShell() {
  const {
    tables,
    selectedTableId,
    selectedTable,
    todaySettled,
    runningCount,
    finalCount,
    nowMs,
    toasts,
    noVacantHint,
    printJob,
    selectTable,
    setDiscount,
    setSplit,
    printBill,
    markPaid,
    triggerMockRunningBill,
    triggerMockFinalBill,
    resetFloor,
    dismissToast,
  } = useBillingDesk();

  const shellRef = useRef<HTMLDivElement | null>(null);
  const ribbonMeasureRef = useRef<HTMLDivElement | null>(null);

  // Measure sticky command ribbon height so the sticky inspector always clears it cleanly
  useEffect(() => {
    const ribbonEl = ribbonMeasureRef.current;
    const shellEl = shellRef.current;
    if (!ribbonEl || !shellEl) return;

    const updateHeight = () => {
      const h = ribbonEl.getBoundingClientRect().height;
      if (h > 0) {
        shellEl.style.setProperty('--ribbon-height', `${Math.ceil(h)}px`);
      }
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(ribbonEl);
    window.addEventListener('resize', updateHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, []);

  const printingTable =
    printJob !== null
      ? tables.find((t) => t.id === printJob.tableId) ?? null
      : null;

  return (
    <>
      {/* Below 1024px wide: paper-styled desktop-only notice */}
      <NarrowScreenNotice />

      {/* Laptop, desktop & large landscape tablet website (>= 1024px) */}
      <div
        ref={shellRef}
        className="relative hidden min-h-screen flex-col bg-alabaster text-tamarind lg:flex"
      >
        <a
          href="#ledger-main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-tamarind focus:px-4 focus:py-2 focus:text-[14px] focus:font-bold focus:text-alabaster"
        >
          Skip to table grid
        </a>

        {/* Subtle paper grain + faint warm vignette */}
        <div className="ledger-canvas-grain" aria-hidden="true" />
        <div className="ledger-canvas-vignette" aria-hidden="true" />

        <div ref={ribbonMeasureRef} className="sticky top-0 z-30">
          <CommandRibbon
            nowMs={nowMs}
            runningCount={runningCount}
            finalCount={finalCount}
            todaySettled={todaySettled}
            noVacantHint={noVacantHint}
            onMockRunningBill={triggerMockRunningBill}
            onMockFinalBill={triggerMockFinalBill}
            onResetFloor={resetFloor}
          />
        </div>

        <ToastStack toasts={toasts} onDismiss={dismissToast} />

        <div className="relative z-10 mx-auto flex w-full max-w-[1900px] flex-1 items-start gap-6 px-6 pb-8 pt-6 xl:gap-8 xl:px-10">
          <main id="ledger-main" className="min-w-0 flex-1">
            <TableGrid
              tables={tables}
              nowMs={nowMs}
              selectedTableId={selectedTableId}
              onSelectTable={selectTable}
              onPrintBill={printBill}
              onMarkPaid={markPaid}
            />
          </main>

          <ReceiptInspector
            selectedTable={selectedTable}
            printingTable={printingTable}
            printJob={printJob}
            nowMs={nowMs}
            onSetDiscount={setDiscount}
            onSetSplit={setSplit}
            onPrintBill={printBill}
            onMarkPaid={markPaid}
          />
        </div>

        <footer className="relative z-10 pb-6 pt-2">
          <div className="mx-auto max-w-[1900px] px-6 xl:px-10">
            <p className="text-center text-[14px] font-semibold text-tamarind/70">
              Arrow keys to move • Enter to select • P to print • Esc to clear
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}

export function BillingDeskApp() {
  return (
    <MotionConfig reducedMotion="user">
      <CashierDeskShell />
    </MotionConfig>
  );
}

export default BillingDeskApp;
