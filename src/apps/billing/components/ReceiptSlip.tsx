import {
  calculateBillBreakdown,
  calculateSplitBreakdown,
} from '../lib/billing';
import {
  formatINR,
  formatINRFromPaise,
  formatReceiptDate,
  formatSignedRoundOff,
  formatTime12h,
} from '../lib/format';
import { formatPaymentRequestTag } from '../lib/menu';
import type { TableBill } from '../types';
import { AnimatedNumber } from './AnimatedNumber';

interface ReceiptSlipProps {
  table: TableBill;
  nowMs: number;
  className?: string;
}

const BARCODE_WIDTHS = [
  2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1,
  2, 1, 3, 1, 2, 1,
];

export function ReceiptSlip({ table, nowMs, className = '' }: ReceiptSlipProps) {
  const breakdown = calculateBillBreakdown(table.items, table.discountPct);
  const split = calculateSplitBreakdown(
    breakdown.grandTotalPaise,
    table.splitWays
  );
  const isRunning = table.state === 'running';
  const displayTimeMs = table.seatedAt ?? nowMs;

  return (
    <div className={`receipt-slip-shadow ${className}`}>
      <div className="receipt-serrated-mask box-paper-grain relative bg-cream px-5 pb-7 pt-6 text-tamarind transition-transform duration-200 ease-out hover:rotate-0">
        {/* Skewered spike pinhole near top center */}
        <div
          aria-hidden="true"
          className="mx-auto mb-3 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-brass bg-alabaster shadow-inner"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-tamarind/45" />
        </div>

        {/* Bold NOT FINAL stamp on running bills */}
        {isRunning && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[34%] z-20 -translate-x-1/2 -rotate-[8deg] rounded-lg border-[3px] border-turmeric/55 px-4 py-1.5 text-center"
          >
            <span className="fraunces-optical block whitespace-nowrap text-[24px] font-extrabold uppercase tracking-[0.14em] text-tamarind/35">
              NOT FINAL
            </span>
          </div>
        )}

        {/* Receipt Header */}
        <div className="text-center">
          <p className="fraunces-optical text-[26px] font-bold leading-none tracking-[0.06em] text-tamarind">
            SERVOX
          </p>
          <p className="mt-1 text-[14px] font-semibold text-tamarind/70">
            Warm Indian Bistro
          </p>
        </div>

        <div className="my-3 border-t border-dashed border-cream-edge" />

        {/* Bill & Table Metadata */}
        <div className="tabular-nums-strict space-y-0.5 text-[14px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-tamarind">{table.label}</span>
            <span className="font-bold text-tamarind">
              {table.billNumber ? `Bill #${table.billNumber}` : 'Draft Bill'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-tamarind/70">
            <span className="font-semibold">{table.covers} covers</span>
            <span className="whitespace-nowrap font-semibold">
              {formatReceiptDate(nowMs)} • {formatTime12h(displayTimeMs)}
            </span>
          </div>
        </div>

        <div className="my-2.5 border-t border-dashed border-cream-edge" />

        {/* Column Header */}
        <div className="mb-1 flex items-center justify-between text-[14px] font-extrabold text-tamarind/70">
          <span>Item</span>
          <span>Amount</span>
        </div>

        {/* All Itemized Lines */}
        <ul
          aria-label={`All bill items for ${table.label}`}
          className="divide-y divide-dashed divide-cream-edge/80"
        >
          {table.items.map((line) => {
            const lineTotal = line.qty * line.unitPrice;
            return (
              <li key={line.id} className="py-1.5 text-[14px]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-snug text-tamarind">
                      <span className="tabular-nums-strict">{line.qty} × </span>
                      <span>{line.name}</span>
                    </p>
                    <p className="tabular-nums-strict mt-0.5 text-[14px] font-medium text-tamarind/70">
                      @ {formatINR(line.unitPrice)} each
                      {line.modifiers.length > 0 && (
                        <span className="ml-1.5 inline-block rounded-full border border-cream-edge bg-alabaster px-2 py-0.5 text-[14px] font-semibold text-tamarind/80">
                          {line.modifiers.join(', ')}
                        </span>
                      )}
                    </p>
                  </div>
                  <span className="tabular-nums-strict shrink-0 font-bold text-tamarind">
                    {formatINR(lineTotal)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="my-3 border-t border-dashed border-cream-edge" />

        {/* Totals Breakdown */}
        <div className="tabular-nums-strict space-y-1.5 text-[14px]">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-tamarind/80">
              {isRunning ? 'Estimated Subtotal' : 'Subtotal'}
            </span>
            <span className="font-bold text-tamarind">
              {formatINRFromPaise(breakdown.grossSubtotalPaise, {
                forceDecimals: true,
              })}
            </span>
          </div>

          {table.discountPct > 0 && (
            <div className="flex items-center justify-between text-cardamom">
              <span className="font-bold">Discount ({table.discountPct}%)</span>
              <span className="font-bold">
                -
                {formatINRFromPaise(breakdown.discountPaise, {
                  forceDecimals: true,
                })}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="font-semibold text-tamarind/80">CGST 2.5%</span>
            <span className="font-semibold text-tamarind">
              {formatINRFromPaise(breakdown.cgstPaise, { forceDecimals: true })}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-semibold text-tamarind/80">SGST 2.5%</span>
            <span className="font-semibold text-tamarind">
              {formatINRFromPaise(breakdown.sgstPaise, { forceDecimals: true })}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-semibold text-tamarind/80">Round-off</span>
            <span className="font-semibold text-tamarind">
              {formatSignedRoundOff(breakdown.roundOffPaise)}
            </span>
          </div>
        </div>

        <div className="my-3 border-t-2 border-dashed border-brass/65" />

        {/* Grand Total */}
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <span className="block text-[15px] font-extrabold text-tamarind">
              {isRunning ? 'Estimated Total' : 'Grand Total'}
            </span>
            {table.paymentMode && (
              <span className="text-[14px] font-semibold text-cardamom">
                {formatPaymentRequestTag(table.paymentMode)}
              </span>
            )}
          </div>

          <AnimatedNumber
            value={breakdown.grandTotalRupees}
            format={formatINR}
            durationSec={0.45}
            className="fraunces-optical tabular-nums-strict text-[30px] font-bold leading-none text-tamarind"
          />
        </div>

        {/* Split Bill Per-Person Line */}
        {table.splitWays > 1 && (
          <div className="mt-2 rounded-lg border border-brass/45 bg-alabaster px-3 py-2 text-center text-[14px] font-bold text-tamarind">
            {split.hasRemainder ? (
              <span className="tabular-nums-strict">
                {formatINRFromPaise(split.baseSharePaise, {
                  forceDecimals: true,
                })}{' '}
                each • last{' '}
                {formatINRFromPaise(split.lastSharePaise, {
                  forceDecimals: true,
                })}{' '}
                ({split.ways} ways)
              </span>
            ) : (
              <span className="tabular-nums-strict">
                {formatINRFromPaise(split.baseSharePaise)} each • {split.ways}{' '}
                ways
              </span>
            )}
          </div>
        )}

        <div className="my-3.5 border-t border-dashed border-cream-edge" />

        {/* CSS Barcode & Footer */}
        <div className="flex flex-col items-center gap-2">
          <div
            aria-hidden="true"
            className="flex h-7 items-stretch justify-center gap-[2px]"
          >
            {BARCODE_WIDTHS.map((width, idx) => (
              <span
                key={idx}
                style={{ width: `${width}px` }}
                className="block bg-tamarind/80"
              />
            ))}
          </div>
          <p className="text-[14px] font-semibold text-tamarind/75">
            Thank you • Visit again
          </p>
        </div>
      </div>
    </div>
  );
}
