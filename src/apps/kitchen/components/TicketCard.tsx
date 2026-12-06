import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useReducedMotionPreference } from '../../../hooks/useReducedMotion';
import { formatElapsedMinutes, formatOrderedTime, getElapsedMinutes } from '../data/kdsData';
import type { TableTicket } from '../types';
import { BrassSpringClip, ThermalBarcode } from './BrassHardware';
import { CheckStampIcon, ClockAlertIcon, ClocheIllustration } from './Icons';
import { PrepProgressRing } from './PrepProgressRing';
import { VoiceWaveform } from './VoiceWaveform';

interface TicketCardProps {
  ticket: TableTicket;
  index: number;
  nowMs: number;
  onMarkFinished: (tableNumber: number) => void;
  onKeyNavigate: (index: number, key: string) => void;
}

const SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 260,
  damping: 24,
};

export function TicketCard({
  ticket,
  index,
  nowMs,
  onMarkFinished,
  onKeyNavigate,
}: TicketCardProps) {
  const reducedMotion = useReducedMotionPreference();
  const [isHovered, setIsHovered] = useState(false);

  const isOrdering = ticket.status === 'ordering';
  const isPlaced = ticket.status === 'placed';
  const isClear = ticket.status === 'clear';

  const elapsedMinutes = isPlaced && ticket.orderedAt !== null ? getElapsedMinutes(ticket.orderedAt, nowMs) : 0;
  const isLate = isPlaced && elapsedMinutes >= 15;

  const surfaceColors = isOrdering
    ? { bg: '#FFF8E6', borderColor: '#F5A623', headerBg: '#F5A623', headerText: '#1E1612', dividerColor: 'rgba(184, 137, 59, 0.45)' }
    : isPlaced
      ? { bg: '#FDECE8', borderColor: '#D9381E', headerBg: '#D9381E', headerText: '#FAF6F0', dividerColor: 'rgba(217, 56, 30, 0.28)' }
      : { bg: '#FFFDF9', borderColor: '#E6DDD0', headerBg: '#FFFDF9', headerText: '#1E1612', dividerColor: 'rgba(230, 221, 208, 0.95)' };

  const statusAriaLabel = isOrdering
    ? `Table ${ticket.tableLabel}, Ordering now, ${ticket.items.length} items streamed`
    : isPlaced
      ? `Table ${ticket.tableLabel}, Cooking undelivered, ordered ${elapsedMinutes} minutes ago${isLate ? ', running late' : ''}`
      : `Table ${ticket.tableLabel}, Clear and ready for guests`;

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      onKeyNavigate(index, e.key);
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && isPlaced && e.target === e.currentTarget) {
      e.preventDefault();
      onMarkFinished(ticket.tableNumber);
    }
  };

  const restDropShadow = isHovered
    ? 'drop-shadow(0 16px 24px rgba(30, 22, 18, 0.20))'
    : 'drop-shadow(0 10px 16px rgba(30, 22, 18, 0.14))';

  return (
    <motion.article
      layout
      data-ticket-index={index}
      tabIndex={0}
      aria-label={statusAriaLabel}
      onKeyDown={handleCardKeyDown}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      initial={false}
      animate={{
        rotate: reducedMotion || isHovered ? 0 : ticket.tiltDeg,
        y: reducedMotion ? 0 : isHovered ? -4 : 0,
      }}
      transition={SPRING_TRANSITION}
      style={isLate ? undefined : { filter: restDropShadow }}
      className={`relative flex h-full flex-col rounded-[4px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-tamarind focus-visible:ring-offset-4 focus-visible:ring-offset-alabaster ${
        isLate ? 'late-outer-flicker' : ''
      }`}
    >
      <BrassSpringClip />

      <motion.div
        animate={{
          backgroundColor:
            isLate && !reducedMotion
              ? ['#FDECE8', '#F4B0A3', '#FDECE8', '#F0A192', '#FDECE8']
              : surfaceColors.bg,
          borderColor: surfaceColors.borderColor,
        }}
        transition={
          isLate && !reducedMotion
            ? {
                backgroundColor: { duration: 0.95, repeat: Infinity, times: [0, 0.2, 0.42, 0.64, 1], ease: 'easeInOut' },
                borderColor: SPRING_TRANSITION,
              }
            : SPRING_TRANSITION
        }
        className={`kot-paper-serrated cotton-rag-texture relative z-10 flex flex-1 flex-col pt-[7px] pb-[7px] ${
          isClear ? 'border-x-[1.5px]' : 'border-x-2'
        } ${isLate ? 'late-red-flicker' : ''}`}
        style={
          isLate
            ? undefined
            : {
                boxShadow: isOrdering
                  ? 'inset 0 0 0 1.5px rgba(245, 166, 35, 0.65), inset 0 1px 0 rgba(255, 253, 249, 0.7)'
                  : isPlaced
                    ? 'inset 0 0 0 1.5px rgba(217, 56, 30, 0.55)'
                    : 'inset 0 0 0 1px rgba(230, 221, 208, 0.9), inset 0 1px 0 rgba(255, 253, 249, 0.9)',
              }
        }
      >
        <motion.div
          animate={{ backgroundColor: surfaceColors.headerBg, color: surfaceColors.headerText }}
          transition={SPRING_TRANSITION}
          className="relative flex items-start justify-between gap-2 px-4 pb-3 pt-4"
        >
          <div className="flex flex-col">
            <span className={`text-[14px] font-extrabold uppercase tracking-[0.14em] ${isPlaced ? 'text-alabaster/90' : 'text-tamarind/70'}`}>
              TABLE
            </span>
            <span
              className={`fraunces-optical tabular-nums-strict text-[56px] font-bold leading-[0.95] tracking-tight min-[1920px]:text-[62px] ${
                isPlaced ? 'table-numeral-emboss-dark text-alabaster' : 'table-numeral-emboss text-tamarind'
              }`}
            >
              {ticket.tableLabel}
            </span>
          </div>

          <div className="pt-1">
            {isOrdering && (
              <span className="enamel-badge inline-flex items-center gap-2 rounded-full border border-tamarind/20 bg-turmeric-wash px-3 py-1 text-[14px] font-extrabold text-tamarind">
                <span className="relative flex h-2.5 w-2.5 items-center justify-center" aria-hidden="true">
                  {!reducedMotion && (
                    <motion.span
                      className="absolute inline-flex h-full w-full rounded-full bg-saffron"
                      animate={{ scale: [1, 1.6, 1], opacity: [0.75, 0, 0.75] }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-saffron" />
                </span>
                <span>Ordering</span>
              </span>
            )}
            {isPlaced && (
              <span className="enamel-badge inline-flex items-center gap-2 rounded-[12px] border border-tamarind/15 bg-alabaster px-2.5 py-1.5 text-[14px] font-extrabold leading-[1.15] text-tamarind">
                <span aria-hidden="true" className="inline-flex h-2.5 w-2.5 shrink-0 rounded-full bg-saffron" />
                <span>Cooking / Undelivered</span>
              </span>
            )}
            {isClear && (
              <span className="enamel-badge inline-flex items-center gap-2 rounded-full border border-cardamom/35 bg-cardamom/10 px-3 py-1 text-[14px] font-extrabold text-cardamom">
                <span aria-hidden="true" className="inline-flex h-2.5 w-2.5 rounded-full bg-cardamom" />
                <span>Clear</span>
              </span>
            )}
          </div>
        </motion.div>

        <div className="relative flex items-center py-0.5">
          <span aria-hidden="true" className="absolute -left-[9px] h-[16px] w-[16px] rounded-full border border-paper-edge bg-alabaster shadow-[inset_-1px_0_2px_rgba(30,22,18,0.12)]" />
          <div className="mx-3 w-full border-t-2 border-dashed" style={{ borderColor: surfaceColors.dividerColor }} />
          <span aria-hidden="true" className="absolute -right-[9px] h-[16px] w-[16px] rounded-full border border-paper-edge bg-alabaster shadow-[inset_1px_0_2px_rgba(30,22,18,0.12)]" />
        </div>

        <div className="flex flex-1 flex-col px-4 pb-3 pt-2.5">
          <AnimatePresence mode="wait" initial={false}>
            {isOrdering && (
              <motion.div
                key="state-ordering"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.18 }}
                className="flex flex-1 flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex flex-col items-center rounded-[10px] border border-turmeric/60 bg-paper/75 px-3 py-2.5">
                    <VoiceWaveform />
                    <div className="mt-1 flex items-center gap-1 text-center">
                      <span className="fraunces-optical text-[16px] font-semibold italic text-tamarind">Listening to voice order</span>
                      <span className="inline-flex gap-0.5" aria-hidden="true">
                        {[0, 1, 2].map((dot) => (
                          <motion.span
                            key={dot}
                            className="inline-block h-1.5 w-1.5 rounded-full bg-saffron"
                            animate={reducedMotion ? { opacity: 1 } : { opacity: [0.25, 1, 0.25] }}
                            transition={{ duration: 1.1, repeat: Infinity, delay: dot * 0.22 }}
                          />
                        ))}
                      </span>
                    </div>
                  </div>
                  <ul className="mt-3 space-y-2" aria-label="Streaming voice items">
                    <AnimatePresence initial={false}>
                      {ticket.items.map((item) => (
                        <motion.li
                          key={item.id}
                          layout
                          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, backgroundColor: 'rgba(245, 166, 35, 0.34)' }}
                          animate={{ opacity: 1, y: 0, backgroundColor: 'rgba(255, 248, 230, 0)' }}
                          transition={{ y: SPRING_TRANSITION, opacity: { duration: 0.2 }, backgroundColor: { duration: 1.1 } }}
                          className="rounded-[8px] border-b border-dashed border-brass/35 px-1.5 py-1.5 last:border-b-0"
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="tabular-nums-strict inline-flex min-w-[44px] shrink-0 items-center justify-center rounded-[8px] border border-turmeric bg-turmeric/25 px-2 py-0.5 text-[22px] font-extrabold leading-tight text-tamarind">
                              {item.quantity}x
                            </span>
                            <div className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
                              <span className="text-[18px] font-bold leading-snug text-tamarind">{item.name}</span>
                              {item.modifier && (
                                <span className="inline-flex items-center rounded-full border border-brass/50 bg-linen px-2.5 py-0.5 text-[14px] font-semibold text-tamarind">
                                  {item.modifier}
                                </span>
                              )}
                            </div>
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </div>
                <p className="border-t border-dashed border-brass/40 pt-2.5 text-center text-[14px] font-semibold text-tamarind/70">
                  Order in progress • awaiting confirmation
                </p>
              </motion.div>
            )}

            {isPlaced && (
              <motion.div
                key="state-placed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, height: 0, overflow: 'hidden', transition: { duration: 0.18, ease: 'easeOut' } }}
                transition={SPRING_TRANSITION}
                className="flex flex-1 flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-saffron/30 bg-paper/80 px-3 py-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="tabular-nums-strict text-[14px] font-bold text-tamarind/70">
                        Ordered {ticket.orderedAt ? formatOrderedTime(ticket.orderedAt) : '--'} •
                      </span>
                      <div className="inline-flex items-center gap-1.5">
                        <PrepProgressRing elapsedMinutes={elapsedMinutes} isLate={isLate} />
                        <span className="fraunces-optical tabular-nums-strict text-[21px] font-bold leading-none text-tamarind">
                          {formatElapsedMinutes(elapsedMinutes)}
                        </span>
                      </div>
                    </div>
                    {isLate && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-saffron px-3 py-1 text-[14px] font-extrabold text-alabaster shadow-sm">
                        <ClockAlertIcon className="h-4 w-4" />
                        <span>Running late</span>
                      </span>
                    )}
                  </div>
                  <ul className="mt-3 divide-y divide-dashed divide-saffron/25" aria-label="Ordered dishes">
                    {ticket.items.map((item) => (
                      <li key={item.id} className="py-2.5 first:pt-1 last:pb-1">
                        <div className="flex items-start gap-2.5">
                          <span className="tabular-nums-strict inline-flex min-w-[44px] shrink-0 items-center justify-center rounded-[8px] border border-saffron/35 bg-paper px-2 py-0.5 text-[22px] font-extrabold leading-tight text-tamarind">
                            {item.quantity}x
                          </span>
                          <div className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1.5 pt-0.5">
                            <span className="text-[18px] font-bold leading-snug text-tamarind min-[1440px]:text-[19px]">{item.name}</span>
                            {item.modifier && (
                              <span className="inline-flex items-center rounded-full border border-tamarind/20 bg-turmeric-wash px-2.5 py-0.5 text-[14px] font-semibold text-tamarind">
                                {item.modifier}
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onMarkFinished(ticket.tableNumber)}
                  aria-label={`Mark Table ${ticket.tableLabel} order finished`}
                  className="mt-1 inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[12px] bg-cardamom px-4 py-3 text-[17px] font-extrabold tracking-tight text-alabaster shadow-[0_4px_0_#1D5838,0_6px_12px_-3px_rgba(30,22,18,0.24)] transition-transform duration-100 hover:bg-[#246C45] active:translate-y-[3px] active:scale-[0.97] active:shadow-[0_1px_0_#1D5838] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-tamarind focus-visible:ring-offset-2 focus-visible:ring-offset-saffron-wash"
                >
                  <CheckStampIcon className="h-5 w-5 shrink-0" />
                  <span>Mark Finished</span>
                </button>
              </motion.div>
            )}

            {isClear && (
              <motion.div
                key="state-clear"
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: [0.96, 1.03, 1] }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                transition={SPRING_TRANSITION}
                className="flex flex-1 flex-col items-center justify-center py-8 text-center"
              >
                <ClocheIllustration className="h-[88px] w-[128px]" />
                <p className="fraunces-optical mt-3 max-w-[220px] text-[18px] font-semibold italic leading-snug text-tamarind/70">
                  Status: Clear / Ready for Guests
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mx-3 flex items-center justify-between gap-2 border-t border-dashed px-1 pb-2.5 pt-2" style={{ borderColor: surfaceColors.dividerColor }}>
          <span className="tabular-nums-strict text-[14px] font-bold tracking-wider text-tamarind/70">KOT #{ticket.kotNumber}</span>
          <ThermalBarcode kotNumber={ticket.kotNumber} />
        </div>
      </motion.div>
    </motion.article>
  );
}
