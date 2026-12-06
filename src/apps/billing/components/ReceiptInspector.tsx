import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotionPreference } from '../hooks/useReducedMotion';
import type { PrintJob } from '../hooks/useBillingDesk';
import { SPRING_BUTTON, SPRING_SETTLE } from '../lib/motion';
import type { TableBill } from '../types';
import { BrassCornerBrackets } from './BrassCornerBrackets';
import { CheckIcon, PrinterIcon } from './icons';
import { PrintAnimation } from './PrintAnimation';
import { ReceiptSlip } from './ReceiptSlip';

interface ReceiptInspectorProps {
  selectedTable: TableBill | null;
  printingTable: TableBill | null;
  printJob: PrintJob | null;
  nowMs: number;
  onSetDiscount: (tableId: number, discountPct: 0 | 5 | 10) => void;
  onSetSplit: (tableId: number, splitWays: 1 | 2 | 3 | 4) => void;
  onPrintBill: (tableId: number) => void;
  onMarkPaid: (tableId: number) => void;
}

const SPLIT_OPTIONS: ReadonlyArray<{ value: 1 | 2 | 3 | 4; label: string }> = [
  { value: 1, label: 'Off' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
];

const DISCOUNT_OPTIONS: ReadonlyArray<{ value: 0 | 5 | 10; label: string }> = [
  { value: 0, label: 'None' },
  { value: 5, label: '5%' },
  { value: 10, label: '10%' },
];

export function ReceiptInspector({
  selectedTable,
  printingTable,
  printJob,
  nowMs,
  onSetDiscount,
  onSetSplit,
  onPrintBill,
  onMarkPaid,
}: ReceiptInspectorProps) {
  const reducedMotion = useReducedMotionPreference();

  const isActiveBill =
    selectedTable !== null &&
    (selectedTable.state === 'running' || selectedTable.state === 'final');

  const isPrinting = printJob !== null && printingTable !== null;

  return (
    <aside
      aria-label="Thermal receipt and quick-settle inspector"
      style={{
        top: 'calc(var(--ribbon-height, 142px) + 12px)',
        maxHeight: 'calc(100vh - var(--ribbon-height, 142px) - 24px)',
      }}
      className="relative flex flex-col rounded-[24px] bg-alabaster lg:sticky lg:w-[340px] lg:shrink-0 xl:w-[30%] xl:min-w-[380px] xl:max-w-[520px]"
    >
      <BrassCornerBrackets />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-5">
        {/* Brass Receipt Spike Visual Stage */}
        <div className="relative flex flex-1 flex-col items-center justify-between pt-2">
          {/* Brass spike shaft rising behind the receipt */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-10 top-1 flex flex-col items-center"
          >
            {/* Pointed spike finial */}
            <div className="h-3 w-1.5 rounded-t-full border border-tamarind/30 bg-brass-light" />
            {/* Brass rod */}
            <div className="brass-hardware-vertical w-[7px] flex-1 border-x border-tamarind/25" />
          </div>

          {/* Receipt / Print / Empty State Content */}
          <div className="relative z-10 w-full pb-3">
            {isPrinting ? (
              <PrintAnimation
                table={printingTable}
                nowMs={nowMs}
                jobKey={printJob.jobKey}
              />
            ) : (
              <AnimatePresence mode="wait">
                {selectedTable === null ? (
                  <motion.div
                    key="empty-spike"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="mx-auto my-12 flex min-h-[220px] max-w-[300px] items-center justify-center rounded-[18px] border border-dashed border-brass/70 bg-cream/85 px-6 py-8 text-center"
                  >
                    <p className="fraunces-optical text-[20px] italic leading-relaxed text-tamarind/80">
                      Select a table to open its bill
                    </p>
                  </motion.div>
                ) : !isActiveBill ? (
                  <motion.div
                    key={`vacant-${selectedTable.id}`}
                    initial={
                      reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={SPRING_SETTLE}
                    className="mx-auto my-10 flex min-h-[200px] max-w-[300px] flex-col items-center justify-center rounded-[18px] border border-cream-edge bg-cream px-6 py-7 text-center shadow-sm"
                  >
                    <p className="text-[15px] font-extrabold text-tamarind">
                      {selectedTable.label}
                    </p>
                    <p className="fraunces-optical mt-1.5 text-[22px] font-bold text-tamarind">
                      Vacant • No bill
                    </p>
                    <p className="mt-2 text-[14px] font-semibold text-tamarind/70">
                      Seats {selectedTable.seats}
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`slip-${selectedTable.id}`}
                    initial={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -12, scale: 0.97 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 76, rotate: 6, scale: 0.94 }
                    }
                    transition={SPRING_SETTLE}
                    className="mx-auto w-full max-w-[330px]"
                  >
                    <ReceiptSlip
                      table={selectedTable}
                      nowMs={nowMs}
                      className="rotate-[0.5deg] transition-transform duration-200 hover:rotate-0"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>

          {/* Brass-and-wood spindle base at the bottom of the spike */}
          <div
            aria-hidden="true"
            className="relative z-10 mt-1 flex flex-col items-center"
          >
            {/* Brass collar */}
            <div className="brass-hardware-horizontal h-3 w-12 rounded-t-md border border-tamarind/30" />
            {/* Turned brass saucer */}
            <div className="brass-hardware-horizontal h-3.5 w-32 rounded-full border border-tamarind/35 shadow-sm" />
            {/* Warm teak wood plinth */}
            <div className="h-4 w-44 rounded-b-[10px] rounded-t-[4px] border border-tamarind/40 bg-[#7A4E2D] shadow-[0_4px_10px_rgba(30,22,18,0.2)]" />
          </div>
        </div>

        {/* Inspector Controls under the spike */}
        <div className="mt-5 space-y-3.5 border-t border-brass/50 pt-4">
          {!isActiveBill && (
            <p className="text-center text-[14px] font-semibold text-tamarind/70">
              {selectedTable === null
                ? 'Choose any active table on the floor to adjust or settle.'
                : 'No active bill on this table.'}
            </p>
          )}

          {/* Split Bill Segmented Control */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[14px] font-bold text-tamarind">
                Split Bill
              </span>
              <span className="text-[14px] font-semibold text-tamarind/70">
                {selectedTable && isActiveBill && selectedTable.splitWays > 1
                  ? `${selectedTable.splitWays} ways`
                  : 'Off'}
              </span>
            </div>
            <div
              role="group"
              aria-label="Split bill ways"
              className="grid grid-cols-4 gap-1.5 rounded-[12px] border border-cream-edge bg-cream p-1"
            >
              {SPLIT_OPTIONS.map((opt) => {
                const active =
                  isActiveBill && selectedTable?.splitWays === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={!isActiveBill}
                    aria-pressed={active}
                    onClick={() =>
                      selectedTable && onSetSplit(selectedTable.id, opt.value)
                    }
                    className={`min-h-[44px] rounded-[9px] text-[14px] font-extrabold transition-colors ${
                      active
                        ? 'bg-tamarind text-alabaster shadow-sm'
                        : 'text-tamarind hover:bg-alabaster disabled:cursor-not-allowed disabled:opacity-45'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Discount Segmented Control */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[14px] font-bold text-tamarind">
                Discount (before GST)
              </span>
              <span className="text-[14px] font-semibold text-tamarind/70">
                {selectedTable && isActiveBill && selectedTable.discountPct > 0
                  ? `${selectedTable.discountPct}% off`
                  : 'None'}
              </span>
            </div>
            <div
              role="group"
              aria-label="Discount percentage"
              className="grid grid-cols-3 gap-1.5 rounded-[12px] border border-cream-edge bg-cream p-1"
            >
              {DISCOUNT_OPTIONS.map((opt) => {
                const active =
                  isActiveBill && selectedTable?.discountPct === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={!isActiveBill}
                    aria-pressed={active}
                    onClick={() =>
                      selectedTable &&
                      onSetDiscount(selectedTable.id, opt.value)
                    }
                    className={`min-h-[44px] rounded-[9px] text-[14px] font-extrabold transition-colors ${
                      active
                        ? 'bg-brass text-cream shadow-sm'
                        : 'text-tamarind hover:bg-alabaster disabled:cursor-not-allowed disabled:opacity-45'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Print Thermal Bill */}
          <motion.button
            type="button"
            disabled={!isActiveBill}
            whileTap={
              !isActiveBill || reducedMotion ? undefined : { scale: 0.99 }
            }
            transition={SPRING_BUTTON}
            onClick={() => selectedTable && onPrintBill(selectedTable.id)}
            className="group inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border-[1.5px] border-cardamom bg-cream px-4 text-[15px] font-extrabold text-cardamom transition-colors hover:bg-cardamom-wash active:bg-cardamom/15 disabled:cursor-not-allowed disabled:border-cream-edge disabled:text-tamarind/45 disabled:hover:bg-cream"
          >
            <PrinterIcon className="h-5 w-5 shrink-0" />
            {selectedTable?.printed ? (
              <span>
                Printed ✓
                <span className="ml-1.5 hidden text-[14px] font-bold text-cardamom/80 group-hover:inline group-focus-visible:inline">
                  (Reprint)
                </span>
              </span>
            ) : (
              <span>Print Thermal Bill</span>
            )}
          </motion.button>

          {/* Primary Action: Mark Paid & Clear Table (56px tall) */}
          <motion.button
            type="button"
            disabled={!isActiveBill}
            whileTap={
              !isActiveBill || reducedMotion ? undefined : { scale: 0.99 }
            }
            transition={SPRING_BUTTON}
            onClick={() => selectedTable && onMarkPaid(selectedTable.id)}
            className="inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[14px] bg-cardamom px-4 text-[16px] font-extrabold text-alabaster shadow-[0_4px_0_#1E5B39] transition-all duration-100 hover:-translate-y-[1px] hover:bg-[#236943] active:translate-y-[2px] active:shadow-[0_1px_0_#1E5B39] disabled:cursor-not-allowed disabled:bg-cream-edge disabled:text-tamarind/45 disabled:shadow-none disabled:hover:translate-y-0"
          >
            <CheckIcon className="h-5 w-5 shrink-0" />
            <span>Mark Paid &amp; Clear Table</span>
          </motion.button>
        </div>
      </div>
    </aside>
  );
}
