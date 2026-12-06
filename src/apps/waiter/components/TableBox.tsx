import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useReducedMotionPreference } from '../../../hooks/useReducedMotion';
import { formatINR, formatINRSpoken, formatTableNumber, formatTime12h, formatWaitMinutes, getElapsedMinutes } from '../lib/format';
import { createHeartbeatVariants, SPRING_BUTTON, SPRING_SETTLE } from '../lib/motion';
import type { TableData } from '../types';
import { BoxItemsBlock } from './BoxItemsBlock';
import { DragToSettle } from './DragToSettle';
import { ChairIcon, CheckIcon, HotPlateIcon, MicIcon, PeopleIcon, PlateIcon, ReceiptIcon } from './icons';
import { Waveform } from './Waveform';

interface TableBoxProps {
  table: TableData;
  gridIndex: number;
  nowMs: number;
  isHighlighted: boolean;
  onMarkCollected: (tableId: number) => void;
  onMarkPaid: (tableId: number) => void;
  onKeyNavigate: (gridIndex: number, key: string) => void;
}

export function TableBox({
  table,
  gridIndex,
  nowMs,
  isHighlighted,
  onMarkCollected,
  onMarkPaid,
  onKeyNavigate,
}: TableBoxProps) {
  const reducedMotion = useReducedMotionPreference();
  const [isHovered, setIsHovered] = useState(false);
  const [isBodyPressed, setIsBodyPressed] = useState(false);
  const [showPaidStamp, setShowPaidStamp] = useState(false);

  const isCollect = table.state === 'collect';
  const isBill = table.state === 'bill';
  const isOrdering = table.state === 'ordering';
  const isNormal = table.state === 'normal';
  const isVacant = isNormal && table.vacant;

  const elapsedMin = table.seatedAt !== null ? getElapsedMinutes(table.seatedAt, nowMs) : 0;

  const palette = isCollect
    ? { bg: '#EBF0FF', border: '#3B52A2', borderWidth: '2px' }
    : isBill
      ? { bg: '#EDF7ED', border: '#2A7B4F', borderWidth: '2px' }
      : isOrdering
        ? { bg: '#FFF8E6', border: '#F5A623', borderWidth: '2px' }
        : { bg: '#FFFDF9', border: '#E6DDD0', borderWidth: '1.5px' };

  const billFormatted = table.billAmount !== null ? formatINR(table.billAmount) : '₹0';

  const ariaLabel = isCollect
    ? `${table.label}, collect KOT hot from kitchen, ${table.covers} covers, wait ${elapsedMin} minutes`
    : isBill
      ? `${table.label}, bill generated, ${formatINRSpoken(table.billAmount ?? 0)}`
      : isOrdering
        ? `${table.label}, ordering via AI, ${table.items.length} items so far`
        : isVacant
          ? `${table.label}, vacant, seats ${table.seats}`
          : `${table.label}, in service, serving ${elapsedMin} minutes`;

  const handleTriggerPaid = () => {
    setShowPaidStamp(true);
    window.setTimeout(() => setShowPaidStamp(false), 650);
    onMarkPaid(table.id);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      onKeyNavigate(gridIndex, e.key);
    }
  };

  const heartbeatVariants = table.state !== 'normal' ? createHeartbeatVariants(table.state, reducedMotion) : undefined;

  return (
    <motion.article
      id={`table-box-${table.id}`}
      data-table-index={gridIndex}
      tabIndex={0}
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => {
        setIsHovered(false);
        setIsBodyPressed(false);
      }}
      onPointerDown={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('button, [role="button"]')) return;
        setIsBodyPressed(true);
      }}
      onPointerUp={() => setIsBodyPressed(false)}
      onPointerCancel={() => setIsBodyPressed(false)}
      animate={{
        y: reducedMotion ? 0 : isHovered ? -3 : 0,
        scale: reducedMotion ? 1 : isBodyPressed ? 0.99 : 1,
        backgroundColor: isBill && !reducedMotion ? ['#EDF7ED', '#BFE7CC', '#EDF7ED', '#A9DDBB', '#EDF7ED'] : palette.bg,
        borderColor: isBill && !reducedMotion ? ['#2A7B4F', '#1D5838', '#2A7B4F', '#1D5838', '#2A7B4F'] : palette.border,
      }}
      transition={
        isBill && !reducedMotion
          ? {
              y: SPRING_SETTLE,
              scale: SPRING_SETTLE,
              backgroundColor: { duration: 1.5, repeat: Infinity, times: [0, 0.15, 0.3, 0.45, 1], ease: 'easeInOut' },
              borderColor: { duration: 1.5, repeat: Infinity, times: [0, 0.15, 0.3, 0.45, 1], ease: 'easeInOut' },
            }
          : SPRING_SETTLE
      }
      style={{ borderWidth: palette.borderWidth, borderStyle: 'solid', willChange: 'transform, box-shadow' }}
      className={`box-paper-grain relative flex min-h-[260px] cursor-default flex-col justify-between rounded-[20px] p-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-tamarind focus-visible:ring-offset-2 focus-visible:ring-offset-alabaster ${
        isHovered ? 'box-paper-shadow-hover' : 'box-paper-shadow'
      } ${isHighlighted ? 'brass-target-ring ring-2 ring-brass' : ''}`}
    >
      {heartbeatVariants && (
        <motion.div
          key={`glow-${table.state}-${reducedMotion ? 'rm' : 'full'}`}
          aria-hidden="true"
          variants={heartbeatVariants}
          animate="pulse"
          style={{ willChange: 'transform, box-shadow' }}
          className="pointer-events-none absolute inset-0 rounded-[20px]"
        />
      )}

      <AnimatePresence>
        {showPaidStamp && (
          <motion.div
            aria-hidden="true"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.4, rotate: -14 }}
            animate={{ opacity: 1, scale: 1, rotate: -6 }}
            exit={{ opacity: 0, scale: 1.1 }}
            transition={SPRING_BUTTON}
            className="pointer-events-none absolute right-4 top-14 z-30 inline-flex items-center gap-1.5 rounded-full border-2 border-cardamom bg-cardamom-wash px-3 py-1 text-[14px] font-extrabold text-cardamom shadow-md"
          >
            <CheckIcon className="h-4 w-4" />
            <span>PAID</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 flex items-start justify-between gap-2">
        <span className="fraunces-optical tabular-nums-strict text-[56px] font-bold leading-[0.9] tracking-tight text-tamarind">
          {formatTableNumber(table.id)}
        </span>
        <div className="flex justify-end pt-0.5 text-right">
          {isCollect && (
            <span className="inline-flex items-center rounded-[10px] border border-indigo-kot/30 bg-paper px-2.5 py-1 text-[13px] font-extrabold uppercase leading-tight tracking-[0.06em] text-indigo-kot">
              COLLECT KOT (Hot) 🍲
            </span>
          )}
          {isBill && (
            <span className="inline-flex items-center rounded-[10px] border border-cardamom/35 bg-paper px-2.5 py-1 text-[13px] font-extrabold uppercase leading-tight tracking-[0.06em] text-cardamom">
              BILL GENERATED ({billFormatted}) 🧾
            </span>
          )}
          {isOrdering && (
            <span className="inline-flex items-center rounded-[10px] border border-turmeric/60 bg-paper px-2.5 py-1 text-[13px] font-extrabold uppercase leading-tight tracking-[0.06em] text-tamarind">
              Ordering via AI 🎙️
            </span>
          )}
          {isNormal && !isVacant && (
            <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-paper-edge bg-alabaster px-2.5 py-1 text-[13px] font-extrabold uppercase leading-tight tracking-[0.06em] text-tamarind">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-cardamom" />
              <span>In Service</span>
            </span>
          )}
          {isVacant && (
            <span className="inline-flex items-center rounded-[10px] border border-paper-edge bg-alabaster px-2.5 py-1 text-[13px] font-extrabold uppercase leading-tight tracking-[0.06em] text-tamarind/70">
              Vacant • Ready for Guests
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-paper-edge pb-2 text-[14px] font-semibold text-tamarind/70">
        {isVacant ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <PeopleIcon className="h-4 w-4 shrink-0" />
              <span>0 covers</span>
            </span>
            <span aria-hidden="true">•</span>
            <span className="font-bold text-tamarind">Seats {table.seats}</span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <PeopleIcon className="h-4 w-4 shrink-0" />
              <span>{table.covers} covers</span>
            </span>
            <span aria-hidden="true">•</span>
            <span className="tabular-nums-strict">Seated {table.seatedAt !== null ? formatTime12h(table.seatedAt) : '--'}</span>
            <span aria-hidden="true">•</span>
            <span className="tabular-nums-strict font-bold text-tamarind">
              {isNormal ? `Serving • ${elapsedMin}m` : `Wait ${formatWaitMinutes(elapsedMin)}`}
            </span>
          </>
        )}
      </div>

      <div className="relative z-10 mt-2.5 flex flex-1 flex-col">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${table.state}-${isVacant ? 'vacant' : 'occupied'}`}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex flex-1 flex-col justify-between gap-2.5"
          >
            {isVacant ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-[14px] border border-dashed border-paper-edge bg-alabaster/55 px-3 py-3 text-center">
                <PlateIcon className="h-10 w-14 text-tamarind/45" />
                <div className="mt-1.5 flex items-center gap-1.5 text-[14px] font-bold text-tamarind">
                  <ChairIcon className="h-4 w-4 text-brass" />
                  <span>Seats {table.seats}</span>
                </div>
                <p className="mt-0.5 text-[14px] font-semibold text-tamarind/70">
                  {table.lastServedAt !== null ? `Last served ${formatTime12h(table.lastServedAt)}` : 'No guests yet today'}
                </p>
              </div>
            ) : (
              <BoxItemsBlock items={table.items} maxLines={isCollect || isBill ? 2 : 3} />
            )}

            <div className="border-t border-paper-edge pt-2">
              {isCollect && (
                <div className="flex items-center gap-2.5">
                  <HotPlateIcon className="h-9 w-9 shrink-0 text-indigo-kot" />
                  <p className="truncate text-[15px] font-bold text-tamarind" title="Order ready at pass">
                    Order ready at pass
                  </p>
                </div>
              )}
              {isBill && (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ReceiptIcon className="h-7 w-7 shrink-0 text-cardamom" />
                      <span className="text-[14px] font-bold text-tamarind/70">Invoice Ready</span>
                    </div>
                    <span className="fraunces-optical tabular-nums-strict shrink-0 text-[24px] font-bold leading-none text-cardamom">
                      {billFormatted}
                    </span>
                  </div>
                  <p className="truncate text-[14px] font-bold text-tamarind" title={`Bill ${billFormatted} • awaiting payment`}>
                    Bill {billFormatted} • awaiting payment
                  </p>
                </div>
              )}
              {isOrdering && (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Waveform />
                    <span className="truncate text-[14px] font-bold text-tamarind">
                      Guest is ordering
                      {!reducedMotion && (
                        <motion.span aria-hidden="true" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.2, repeat: Infinity }}>
                          ...
                        </motion.span>
                      )}
                      {reducedMotion && '...'}
                    </span>
                  </div>
                  <MicIcon className="h-5 w-5 shrink-0 text-turmeric" />
                </div>
              )}
              {isNormal && !isVacant && (
                <p className="truncate text-[14px] font-semibold text-tamarind/70">
                  {table.items.length > 0 ? 'Food served • enjoying' : 'No active order • awaiting dishes'}
                </p>
              )}
              {isVacant && <p className="truncate text-[14px] font-semibold text-tamarind/70">Ready for seating</p>}
            </div>

            <div>
              {isCollect && (
                <button
                  type="button"
                  onClick={() => onMarkCollected(table.id)}
                  aria-label={`Mark ${table.label} collected`}
                  className="inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-indigo-kot px-4 py-2.5 text-[16px] font-extrabold text-alabaster shadow-[0_3px_0_#293B7A,0_6px_12px_-3px_rgba(59,82,162,0.28)] transition-all duration-100 hover:-translate-y-[1px] hover:bg-[#314690] active:translate-y-[2px] active:shadow-[0_1px_0_#293B7A] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-tamarind focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-wash"
                >
                  <CheckIcon className="h-5 w-5 shrink-0" />
                  <span>Collected</span>
                </button>
              )}
              {isBill && (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleTriggerPaid}
                    aria-label={`Mark ${table.label} served and paid`}
                    className="inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-cardamom px-4 py-2.5 text-[16px] font-extrabold text-alabaster shadow-[0_3px_0_#1D5838,0_6px_12px_-3px_rgba(42,123,79,0.28)] transition-all duration-100 hover:-translate-y-[1px] hover:bg-[#236943] active:translate-y-[2px] active:shadow-[0_1px_0_#1D5838] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-tamarind focus-visible:ring-offset-2 focus-visible:ring-offset-cardamom-wash"
                  >
                    <CheckIcon className="h-5 w-5 shrink-0" />
                    <span>Served & Paid</span>
                  </button>
                  <DragToSettle tableLabel={table.label} onComplete={handleTriggerPaid} />
                </div>
              )}
              {isOrdering && (
                <div className="flex items-center justify-between text-[14px] font-bold text-tamarind/70">
                  <span>Voice order active</span>
                  <span className="tabular-nums-strict inline-flex items-center gap-1 text-tamarind">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={table.items.length}
                        initial={reducedMotion ? { opacity: 0 } : { y: 8, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={reducedMotion ? { opacity: 0 } : { y: -8, opacity: 0 }}
                        transition={{ duration: 0.16 }}
                      >
                        {table.items.length}
                      </motion.span>
                    </AnimatePresence>
                    <span>{table.items.length === 1 ? 'item' : 'items'} so far</span>
                  </span>
                </div>
              )}
              {isNormal && !isVacant && (
                <div className="flex items-center justify-between text-[14px] font-semibold text-tamarind/70">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckIcon className="h-4 w-4 text-cardamom" />
                    <span className="tabular-nums-strict">
                      {table.items.length > 0 ? `${table.items.length} ${table.items.length === 1 ? 'item' : 'items'} served` : '0 active items'}
                    </span>
                  </span>
                  <span>All calm</span>
                </div>
              )}
              {isVacant && (
                <div className="flex items-center justify-between text-[14px] font-semibold text-tamarind/70">
                  <span>Table clean</span>
                  <span>Ready</span>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.article>
  );
}
