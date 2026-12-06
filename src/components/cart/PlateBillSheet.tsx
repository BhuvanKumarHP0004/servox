import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Sparkles, X } from 'lucide-react';
import { useRef } from 'react';
import clsx from 'clsx';
import { useDialogA11y } from '../../hooks/useDialogA11y';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { formatINR } from '../../lib/format';
import {
  calculateCartPricing,
  getCompleteYourBites,
  getUnlockRewards,
  UNLOCK_THRESHOLD,
} from '../../lib/pricing';
import { useStore } from '../../store/useStore';
import { VegDot } from '../ui/CustomMarks';
import { DishImage } from '../ui/DishImage';

export function PlateBillSheet() {
  const isBillOpen = useStore((s) => s.isBillOpen);
  const setBillOpen = useStore((s) => s.setBillOpen);
  const cart = useStore((s) => s.cart);
  const menu = useStore((s) => s.menu);
  const orderStatus = useStore((s) => s.orderStatus);
  const flaggedSoldOutIds = useStore((s) => s.flaggedSoldOutIds);
  const addItem = useStore((s) => s.addItem);
  const decrementItem = useStore((s) => s.decrementItem);
  const claimUnlockReward = useStore((s) => s.claimUnlockReward);
  const placeOrder = useStore((s) => s.placeOrder);
  const requestFinalBill = useStore((s) => s.requestFinalBill);
  const reduced = useReducedMotion();

  const sheetRef = useRef<HTMLDivElement | null>(null);
  useDialogA11y(isBillOpen, sheetRef, () => setBillOpen(false));

  const summary = calculateCartPricing(cart, menu);
  const rewards = getUnlockRewards(menu);
  const completeBites = getCompleteYourBites(menu, cart);

  return (
    <AnimatePresence>
      {isBillOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setBillOpen(false)}
            className="fixed inset-0 bg-ink/40"
          />

          <motion.section
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Your Plate and Bill"
            initial={reduced ? { opacity: 0 } : { y: '100%' }}
            animate={reduced ? { opacity: 1 } : { y: 0 }}
            exit={reduced ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            className="torn-top-edge relative z-50 flex max-h-[90dvh] w-full max-w-[540px] flex-col bg-linen pt-4 shadow-slip-lifted"
          >
            {/* Deckle / torn linen paper top edge */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 16"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -top-[14px] left-0 h-[15px] w-full"
            >
              <path
                d="M0,11 Q14,3 28,9 T56,7 T84,11 T112,5 T140,10 T168,6 T196,11 T224,5 T252,10 T280,6 T308,11 T336,5 T364,10 T392,7 L400,9 L400,16 L0,16 Z"
                fill="#F6F1E9"
              />
            </svg>
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-brass/30 px-4 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/65">
                  Table 04 • Tasting Ledger
                </p>
                <h2 className="font-display-serif text-[21px] font-semibold text-ink">
                  Your Plate & Bill
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBillOpen(false)}
                aria-label="Close plate and bill"
                className="tactile-slip flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-brass/70 text-ink hover:bg-slip"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable ledger body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {/* Order status stamps */}
              {orderStatus === 'ordered' && (
                <motion.div
                  initial={{ scale: 1.15, rotate: -6, opacity: 0 }}
                  animate={{ scale: 1, rotate: -1.5, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                  className="rounded-lg border-2 border-ink bg-slip px-3 py-2 text-center text-[12px] font-extrabold uppercase tracking-widest text-ink shadow-sm"
                >
                  ORDER SENT TO KITCHEN
                </motion.div>
              )}

              {orderStatus === 'bill_requested' && (
                <motion.div
                  initial={{ scale: 1.15, rotate: 4, opacity: 0 }}
                  animate={{ scale: 1, rotate: -1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                  className="rounded-xl border-2 border-brass bg-gold/25 p-3 text-center shadow-slip"
                >
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-ink">
                    BILL REQUESTED • A server is on the way
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink/75 tabular-nums">
                    Receipt #SVX-0409 • Final Ledger Preview Below
                  </p>
                </motion.div>
              )}

              {/* Engine 1: Threshold-Unlocked Cross-Selling (₹280) */}
              {!summary.isUnlocked ? (
                <div className="tactile-slip rounded-xl border border-brass/60 p-3">
                  <div className="flex items-center justify-between text-[12px] font-semibold text-ink tabular-nums">
                    <span>
                      Add {formatINR(summary.amountToUnlock)} more to unlock special prices
                    </span>
                    <span className="text-brass">
                      {formatINR(summary.qualifyingSubtotal)} / {formatINR(UNLOCK_THRESHOLD)}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-linen border border-brass/30">
                    <div
                      className="h-full rounded-full bg-brass transition-all duration-300"
                      style={{ width: `${summary.unlockProgressPct}%` }}
                    />
                  </div>
                </div>
              ) : (
                <motion.div
                  initial={reduced ? false : { scale: 0.96, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                  className="tactile-slip rounded-xl border-2 border-sage bg-slip p-3 shadow-slip"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-sage" aria-hidden="true" />
                      <h3 className="font-display-serif text-[15px] font-semibold text-ink">
                        Special Prices Unlocked 💎
                      </h3>
                    </div>
                    <span className="rounded-full border border-sage/40 bg-sage/15 px-2 py-0.5 text-[10px] font-bold text-sage">
                      Unlocked ≥ {formatINR(UNLOCK_THRESHOLD)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-ink/75">
                    Add any one of these items
                  </p>

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    {rewards.map((reward) => {
                      const isThisClaimed = summary.claimedRewardId === reward.id;
                      const otherClaimed =
                        summary.hasClaimedReward && !isThisClaimed;

                      return (
                        <button
                          key={reward.id}
                          type="button"
                          disabled={otherClaimed}
                          onClick={() => claimUnlockReward(reward.id)}
                          className={clsx(
                            'flex min-h-[56px] cursor-pointer items-center gap-2 rounded-lg border p-2 text-left transition-colors',
                            isThisClaimed
                              ? 'border-sage bg-sage/15'
                              : otherClaimed
                                ? 'cursor-not-allowed border-brass/30 bg-linen opacity-60'
                                : 'border-brass/70 bg-linen hover:bg-gold/20'
                          )}
                        >
                          <DishImage
                            imageKey={reward.imageKey}
                            name={reward.name}
                            sizeClass="w-14 h-14"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-bold text-ink">
                              {reward.name}
                            </p>
                            <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                              <span className="font-extrabold text-sage">
                                {formatINR(reward.unlock!.special)}
                              </span>
                              <span className="line-through text-ink/50">
                                {formatINR(reward.unlock!.anchor)}
                              </span>
                            </div>
                            <span className="text-[10px] font-semibold text-ink/70">
                              {isThisClaimed
                                ? '✓ Claimed'
                                : otherClaimed
                                  ? 'Claimed one'
                                  : 'Tap to claim'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* Itemized ledger slips */}
              {summary.lines.length === 0 ? (
                <div className="tactile-slip rounded-xl border border-brass/40 p-6 text-center">
                  <p className="font-display-serif italic text-[16px] text-ink/80">
                    Your tasting ledger is empty. Ask Servox or browse the visual menu to add dishes.
                  </p>
                </div>
              ) : (
                <div className="tactile-slip tactile-slip-grain rounded-xl border border-brass/50 p-3.5 space-y-3">
                  {summary.lines.map((priced) => {
                    const { item, line, lineTotal, isClaimedUnlock, upgradeLabels } = priced;
                    const isFlagged = flaggedSoldOutIds.includes(item.id);
                    const oldLineTotal = item.anchorPrice
                      ? item.anchorPrice * line.qty
                      : Math.ceil((lineTotal * 1.18) / 5) * 5;
                    return (
                      <div key={item.id} className="border-b border-dashed border-brass/35 pb-2.5 last:border-b-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <VegDot veg={item.veg} size={13} />
                            <span className="font-display-serif truncate text-[15px] font-semibold text-ink">
                              {item.name}
                            </span>
                            {isClaimedUnlock && (
                              <span className="shrink-0 rounded-full bg-sage/15 px-1.5 py-0.5 text-[10px] font-bold text-sage">
                                Special 💎
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="inline-flex items-center gap-1 rounded-full border border-brass/60 bg-linen px-1.5 py-0.5 text-[12px] font-bold text-ink tabular-nums">
                              <button
                                type="button"
                                aria-label={`Decrease ${item.name}`}
                                onClick={() => decrementItem(item.id)}
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full hover:bg-slip"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="min-w-[14px] text-center">{line.qty}</span>
                              <button
                                type="button"
                                aria-label={`Increase ${item.name}`}
                                onClick={() => addItem(item.id)}
                                disabled={line.qty >= item.stock}
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full hover:bg-slip disabled:opacity-40"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <div className="flex flex-col items-end tabular-nums">
                              <span className="text-[11px] font-medium line-through text-ink/45">
                                {formatINR(oldLineTotal)}
                              </span>
                              <span className="rounded-full bg-sage/15 px-2 py-0.5 text-[13px] font-extrabold text-sage">
                                {formatINR(lineTotal)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {upgradeLabels.map((lbl) => (
                          <p key={lbl} className="pl-5 pt-0.5 text-[11px] font-medium text-ink/70 tabular-nums">
                            ↳ {lbl}
                          </p>
                        ))}

                        {isFlagged && (
                          <p className="mt-1 pl-5 text-[11px] font-bold text-clay">
                            ⚠ Another table took the last portion—adjust qty or swap dish.
                          </p>
                        )}
                      </div>
                    );
                  })}

                  {summary.sharingPlatterApplied && (
                    <div className="flex items-center justify-between pt-1 text-[12px] font-semibold text-sage tabular-nums">
                      <span>Sharing Platter Craft Bundle</span>
                      <span>−{formatINR(summary.sharingPlatterDiscount)}</span>
                    </div>
                  )}

                  {summary.totalSavings > 0 && (
                    <div className="flex items-center justify-between rounded-lg bg-sage/12 px-2.5 py-1.5 text-[12px] font-bold text-sage tabular-nums">
                      <span>You saved</span>
                      <span>{formatINR(summary.totalSavings)}</span>
                    </div>
                  )}

                  {/* Totals breakdown */}
                  <div className="border-t border-brass/40 pt-2.5 space-y-1 text-[13px] tabular-nums">
                    <div className="flex justify-between text-ink/75">
                      <span>Subtotal</span>
                      <span>{formatINR(summary.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-ink/75">
                      <span>GST (5%)</span>
                      <span>{formatINR(summary.gst)}</span>
                    </div>
                    <div className="flex justify-between pt-1 text-[17px] font-bold text-ink">
                      <span className="font-display-serif">Total</span>
                      <span>{formatINR(summary.grandTotal)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer: Engine 3 Complete Your Bites + Place Order / Request Final Bill */}
            <div className="shrink-0 border-t border-brass/35 bg-linen px-4 pb-5 pt-3 space-y-3">
              {completeBites.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-ink/70">
                    Special Prices • Complete Your Bites
                  </p>
                  <div className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto pb-1">
                    {completeBites.map((bite, idx) => {
                      const oldBitePrice =
                        bite.anchorPrice ?? Math.ceil((bite.price * 1.18) / 5) * 5;
                      return (
                        <button
                          key={bite.id}
                          type="button"
                          onClick={() => addItem(bite.id)}
                          className={clsx(
                            'tactile-slip flex min-w-[186px] shrink-0 snap-start cursor-pointer items-center gap-2.5 rounded-xl border border-brass/70 p-2 text-left transition-transform active:scale-95',
                            idx % 2 === 0 ? '-rotate-[1deg]' : 'rotate-[1deg]'
                          )}
                        >
                          <DishImage
                            imageKey={bite.imageKey}
                            name={bite.name}
                            sizeClass="w-14 h-14"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-semibold text-ink">
                              {bite.name}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1.5 tabular-nums">
                              <span className="text-[11px] line-through text-ink/45">
                                {formatINR(oldBitePrice)}
                              </span>
                              <span className="rounded-full bg-sage/15 px-1.5 py-0.5 text-[12px] font-extrabold text-sage">
                                + {formatINR(bite.price)}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {orderStatus === 'browsing' ? (
                <button
                  type="button"
                  disabled={summary.lines.length === 0}
                  onClick={placeOrder}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-full bg-clay px-5 py-3 text-[16px] font-semibold text-slip shadow-slip transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-ink/25 disabled:text-ink/50"
                >
                  Place Order • {formatINR(summary.grandTotal)}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={orderStatus === 'bill_requested'}
                  onClick={requestFinalBill}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-full bg-clay px-5 py-3 text-[16px] font-semibold text-slip shadow-slip transition-transform active:scale-[0.98] disabled:bg-sage disabled:text-slip"
                >
                  {orderStatus === 'bill_requested'
                    ? '✓ Final Bill Requested'
                    : `Request Final Bill • ${formatINR(summary.grandTotal)}`}
                </button>
              )}
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}
