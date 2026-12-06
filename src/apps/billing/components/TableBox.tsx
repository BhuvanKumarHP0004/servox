import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useReducedMotionPreference } from '../hooks/useReducedMotion';
import { calculateBillBreakdown } from '../lib/billing';
import {
  formatElapsedMinutes,
  formatINR,
  formatINRFromPaise,
  formatTableNumber,
  formatTime12h,
  getElapsedMinutes,
} from '../lib/format';
import { formatPaymentRequestTag } from '../lib/menu';
import {
  createFinalBillHeartbeatVariants,
  SPRING_BUTTON,
  SPRING_SETTLE,
} from '../lib/motion';
import type { TableBill } from '../types';
import { AnimatedNumber } from './AnimatedNumber';
import { BoxItemsBlock } from './BoxItemsBlock';
import {
  ChairIcon,
  CheckIcon,
  HourglassIcon,
  PeopleIcon,
  PlateIcon,
  PrinterIcon,
  ReceiptIcon,
} from './icons';

interface TableBoxProps {
  table: TableBill;
  gridIndex: number;
  nowMs: number;
  isSelected: boolean;
  onSelect: (tableId: number) => void;
  onPrintBill: (tableId: number) => void;
  onMarkPaid: (tableId: number) => void;
  onKeyNavigate: (gridIndex: number, key: string) => void;
}

export function TableBox({
  table,
  gridIndex,
  nowMs,
  isSelected,
  onSelect,
  onPrintBill,
  onMarkPaid,
  onKeyNavigate,
}: TableBoxProps) {
  const reducedMotion = useReducedMotionPreference();
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const isRunning = table.state === 'running';
  const isFinal = table.state === 'final';
  const isSettled = table.state === 'settled';
  const isVacant = table.state === 'vacant';
  const isState3 = isVacant || isSettled;

  const breakdown = calculateBillBreakdown(table.items, table.discountPct);
  const subtotalRupees = Math.round(breakdown.discountedSubtotalPaise / 100);
  const elapsedMinutes =
    table.seatedAt !== null ? getElapsedMinutes(table.seatedAt, nowMs) : 0;

  const palette = isRunning
    ? {
        bg: '#FFF8E6',
        border: '#F5A623',
        borderWidth: '2px',
      }
    : isFinal
      ? {
          bg: '#EDF7ED',
          border: '#2A7B4F',
          borderWidth: '2px',
        }
      : {
          bg: '#FFFDF9',
          border: '#E6DDD0',
          borderWidth: '1.5px',
        };

  const heartbeatVariants = isFinal
    ? createFinalBillHeartbeatVariants(reducedMotion)
    : undefined;

  const ariaLabel = isFinal
    ? `Select ${table.label}, final bill generated, ${formatINR(breakdown.grandTotalRupees)}`
    : isRunning
      ? `Select ${table.label}, running bill, subtotal ${formatINR(subtotalRupees)}`
      : isSettled
        ? `Select ${table.label}, settled`
        : `Select ${table.label}, vacant, seats ${table.seats}`;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (
      e.key === 'ArrowRight' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown'
    ) {
      e.preventDefault();
      onKeyNavigate(gridIndex, e.key);
    }
  };

  return (
    <motion.div
      layout={!reducedMotion}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => {
        setIsHovered(false);
        setIsPressed(false);
      }}
      onPointerDown={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('[data-footer-action="true"]')) return;
        setIsPressed(true);
      }}
      onPointerUp={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
      animate={{
        y: reducedMotion ? 0 : isHovered ? -3 : 0,
        scale: reducedMotion ? 1 : isPressed ? 0.99 : 1,
        backgroundColor: palette.bg,
        borderColor: palette.border,
      }}
      transition={SPRING_SETTLE}
      style={{
        borderWidth: palette.borderWidth,
        borderStyle: 'solid',
        willChange: 'transform, box-shadow',
      }}
      className={`box-paper-grain relative flex min-h-[364px] flex-col rounded-[20px] p-4 ${
        isHovered ? 'box-paper-shadow-hover' : 'box-paper-shadow'
      } ${
        isSelected
          ? 'ring-[3px] ring-brass ring-offset-[3px] ring-offset-alabaster'
          : ''
      }`}
    >
      {/* Absolutely positioned organic lub-dub glow for STATE 2 (zero layout shift) */}
      {heartbeatVariants && (
        <motion.div
          key={`final-glow-${reducedMotion ? 'rm' : 'full'}`}
          aria-hidden="true"
          variants={heartbeatVariants}
          animate="pulse"
          style={{ willChange: 'transform, box-shadow' }}
          className="pointer-events-none absolute inset-0 rounded-[20px]"
        />
      )}

      {/* Top-left tiny brass rivet dot */}
      <span
        aria-hidden="true"
        className="brass-hardware-vertical pointer-events-none absolute left-2.5 top-2.5 z-20 h-2 w-2 rounded-full border border-tamarind/25"
      />

      {/* Real button covering the box body for keyboard/mouse/touch selection */}
      <button
        type="button"
        id={`table-box-${table.id}`}
        data-table-index={gridIndex}
        aria-label={ariaLabel}
        aria-pressed={isSelected}
        onClick={() => onSelect(table.id)}
        onKeyDown={handleKeyDown}
        className="relative z-10 flex flex-1 cursor-pointer flex-col text-left focus-visible:rounded-[14px]"
      >
        {/* 1. HEADER ROW: Huge Fraunces Table Number + State Badge */}
        <div className="flex w-full items-start justify-between gap-2 pl-2">
          <span className="fraunces-optical tabular-nums-strict text-[44px] font-bold leading-[0.92] tracking-tight text-tamarind xl:text-[48px]">
            {formatTableNumber(table.id)}
          </span>

          <div className="flex justify-end pt-0.5">
            {isRunning && (
              <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-turmeric bg-cream px-2.5 py-1 text-left text-[12px] font-extrabold uppercase leading-tight tracking-[0.06em] text-tamarind">
                <HourglassIcon className="h-3.5 w-3.5 shrink-0 text-tamarind" />
                <span>RUNNING BILL • NOT FINAL</span>
              </span>
            )}

            {isFinal && (
              <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-cardamom/50 bg-cream px-2.5 py-1 text-left text-[12px] font-extrabold uppercase leading-tight tracking-[0.06em] text-cardamom">
                <ReceiptIcon className="h-4 w-4 shrink-0 text-cardamom" />
                <span>FINAL BILL GENERATED 🧾</span>
              </span>
            )}

            {isVacant && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-cream-edge bg-alabaster px-2.5 py-1 text-[12px] font-extrabold uppercase leading-tight tracking-[0.06em] text-tamarind/75">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-cardamom"
                />
                <span>Vacant • Ready</span>
              </span>
            )}

            {isSettled && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-brass bg-alabaster px-2.5 py-1 text-[12px] font-extrabold uppercase leading-tight tracking-[0.06em] text-tamarind">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-cardamom"
                />
                <span>Settled</span>
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-brass bg-cream text-brass">
                  <CheckIcon className="h-3 w-3" />
                </span>
              </span>
            )}
          </div>
        </div>

        {/* 2. META ROW: Covers, Seated Time, Elapsed Time (or Seats for State 3) */}
        <div className="mt-2.5 flex w-full flex-wrap items-center gap-x-2 gap-y-1 border-b border-cream-edge pb-2 text-[14px] font-semibold text-tamarind/70">
          {isState3 ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-tamarind">
                <ChairIcon className="h-4 w-4 shrink-0 text-brass" />
                <span>Seats {table.seats}</span>
              </span>
              <span aria-hidden="true">•</span>
              <span>{isSettled ? 'Just settled' : 'Open for seating'}</span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <PeopleIcon className="h-4 w-4 shrink-0" />
                <span>{table.covers} covers</span>
              </span>
              <span aria-hidden="true">•</span>
              <span className="tabular-nums-strict">
                Seated{' '}
                {table.seatedAt !== null ? formatTime12h(table.seatedAt) : '--'}
              </span>
              <span aria-hidden="true">•</span>
              <span className="tabular-nums-strict font-bold text-tamarind">
                {formatElapsedMinutes(elapsedMinutes)}
              </span>
            </>
          )}
        </div>

        {/* 3 + 4. STATE BODY (Items Block + Totals Row) */}
        <div className="mt-2.5 flex w-full flex-1 flex-col">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={table.state}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={SPRING_SETTLE}
              className="flex flex-1 flex-col justify-between gap-2.5"
            >
              {/* 3. ITEMS BLOCK (or State 3 Seat & Last-Bill Card) */}
              {isState3 ? (
                <div className="flex min-h-[136px] flex-1 flex-col items-center justify-center rounded-[14px] border border-dashed border-cream-edge bg-alabaster/55 px-3 py-3 text-center">
                  <PlateIcon className="h-11 w-16 text-cream-edge" />
                  <p className="mt-1.5 text-[15px] font-bold text-tamarind">
                    Seats {table.seats}
                  </p>
                  <p
                    className="mt-0.5 line-clamp-2 text-[14px] font-semibold text-tamarind/70"
                    title={
                      table.lastBill
                        ? `Last bill ${formatINR(table.lastBill.amount)} • Paid via ${table.lastBill.paidVia} • ${formatTime12h(table.lastBill.paidAt)}`
                        : 'No bills yet today'
                    }
                  >
                    {table.lastBill
                      ? `Last bill ${formatINR(table.lastBill.amount)} • Paid via ${table.lastBill.paidVia} • ${formatTime12h(table.lastBill.paidAt)}`
                      : 'No bills yet today'}
                  </p>
                </div>
              ) : (
                <BoxItemsBlock items={table.items} maxLines={4} />
              )}

              {/* 4. TOTALS ROW */}
              <div className="border-t border-cream-edge pt-2.5">
                {isRunning && (
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <motion.span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full bg-turmeric"
                          animate={
                            reducedMotion
                              ? undefined
                              : { opacity: [0.45, 1, 0.45], scale: [0.9, 1.1, 0.9] }
                          }
                          transition={{
                            duration: 3.2,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        />
                        <span className="text-[14px] font-bold text-tamarind/70">
                          Subtotal so far
                        </span>
                      </div>
                      <AnimatedNumber
                        value={subtotalRupees}
                        format={formatINR}
                        durationSec={0.5}
                        className="fraunces-optical tabular-nums-strict mt-0.5 block text-[30px] font-bold leading-none text-tamarind xl:text-[32px]"
                      />
                    </div>

                    <div className="text-right">
                      <span className="tabular-nums-strict text-[14px] font-bold text-tamarind/70">
                        {breakdown.itemCount}{' '}
                        {breakdown.itemCount === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                  </div>
                )}

                {isFinal && (
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[14px] font-semibold text-tamarind/70">
                      <span className="tabular-nums-strict truncate">
                        Subtotal {formatINRFromPaise(breakdown.discountedSubtotalPaise)} • GST 5%{' '}
                        {formatINRFromPaise(breakdown.totalGstPaise, {
                          forceDecimals: true,
                        })}
                      </span>
                      <span className="tabular-nums-strict shrink-0 font-bold">
                        {breakdown.itemCount}{' '}
                        {breakdown.itemCount === 1 ? 'item' : 'items'}
                      </span>
                    </div>

                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <AnimatedNumber
                          value={breakdown.grandTotalRupees}
                          format={formatINR}
                          durationSec={0.5}
                          className="fraunces-optical tabular-nums-strict text-[30px] font-bold leading-none text-tamarind xl:text-[32px]"
                        />
                        <span className="text-[14px] font-bold text-tamarind/70">
                          incl. GST
                        </span>
                      </div>

                      <span className="truncate rounded-full border border-cardamom/35 bg-cream px-2.5 py-0.5 text-[14px] font-bold text-cardamom">
                        {formatPaymentRequestTag(table.paymentMode)}
                      </span>
                    </div>
                  </div>
                )}

                {isState3 && (
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[14px] font-semibold text-tamarind/70">
                      {table.lastBill ? 'Last settled' : 'Floor status'}
                    </span>
                    <span className="fraunces-optical tabular-nums-strict text-[30px] font-bold leading-none text-tamarind/75">
                      {table.lastBill ? formatINR(table.lastBill.amount) : '—'}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </button>

      {/* 5. FOOTER ROW */}
      <div className="relative z-20 mt-3 pt-0.5">
        {isRunning && (
          <div className="flex min-h-[48px] items-center justify-between gap-2 rounded-[12px] border border-turmeric/40 bg-cream/70 px-3 text-[14px] font-bold text-tamarind/75">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="h-2 w-2 shrink-0 rounded-full bg-turmeric" aria-hidden="true" />
              <span>Live • Dining</span>
            </span>
            <span className="whitespace-nowrap text-tamarind">
              {table.discountPct > 0 ? `${table.discountPct}% disc.` : 'Open bill →'}
            </span>
          </div>
        )}

        {isFinal && (
          <div
            data-footer-action="true"
            className="grid grid-cols-2 gap-2"
          >
            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              transition={SPRING_BUTTON}
              onClick={(e) => {
                e.stopPropagation();
                onPrintBill(table.id);
              }}
              aria-label={`Print bill for ${table.label}`}
              className="group relative inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[12px] border-[1.5px] border-cardamom bg-cream px-2.5 text-[15px] font-extrabold text-cardamom transition-colors hover:bg-cardamom-wash active:bg-cardamom/15"
            >
              <PrinterIcon className="h-4 w-4 shrink-0" />
              {table.printed ? (
                <>
                  <span>Printed ✓</span>
                  <span className="pointer-events-none absolute -top-2.5 right-2 hidden rounded-full border border-cardamom bg-cream px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-cardamom shadow-sm group-hover:inline-block group-focus-visible:inline-block">
                    Reprint
                  </span>
                </>
              ) : (
                <span>Print Bill</span>
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              transition={SPRING_BUTTON}
              onClick={(e) => {
                e.stopPropagation();
                onMarkPaid(table.id);
              }}
              aria-label={`Mark ${table.label} paid`}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[12px] bg-cardamom px-2.5 text-[15px] font-extrabold text-alabaster shadow-[0_3px_0_#1E5B39] transition-all duration-100 hover:-translate-y-[1px] hover:bg-[#236943] active:translate-y-[2px] active:shadow-[0_1px_0_#1E5B39]"
            >
              <CheckIcon className="h-4 w-4 shrink-0" />
              <span>Mark Paid</span>
            </motion.button>
          </div>
        )}

        {isState3 && (
          <div className="flex min-h-[48px] items-center justify-between rounded-[12px] border border-cream-edge bg-alabaster/70 px-3 text-[14px] font-semibold text-tamarind/70">
            <span className="truncate">
              {table.lastBill
                ? `Paid via ${table.lastBill.paidVia} • ${formatTime12h(table.lastBill.paidAt)}`
                : 'Ready for next guests'}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
