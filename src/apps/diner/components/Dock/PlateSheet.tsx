import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useServox } from '../../store/useServox';
import { CloseIcon, DietaryMark, MinusIcon, PlusIcon, ReceiptIcon } from '../common/Icons';

const inr = new Intl.NumberFormat('en-IN');

export function PlateSheet() {
  const { state, dispatch, cartCount, cartTotal } = useServox();
  const [stampMessage, setStampMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!state.plateSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dispatch({ type: 'SET_PLATE_SHEET_OPEN', open: false });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, state.plateSheetOpen]);

  const entries = Object.entries(state.cart)
    .filter(([, qty]) => qty > 0)
    .map(([dishId, qty]) => {
      const dish = state.menuItems.find((d) => d.id === dishId);
      return dish ? { dish, qty } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const specialPriceDishes = state.menuItems
    .filter((d) => d.originalPrice && d.originalPrice > d.price && d.availability.status !== 'soldout')
    .slice(0, 3);

  const cgst = Math.round(cartTotal * 0.025);
  const sgst = Math.round(cartTotal * 0.025);
  const grandTotal = cartTotal + cgst + sgst;
  const isFinalBill = state.plateSheetMode === 'final-bill';

  const triggerStamp = (message: string) => {
    if (entries.length === 0) return;
    setStampMessage(message);
    window.setTimeout(() => {
      setStampMessage(null);
      dispatch({ type: 'SET_PLATE_SHEET_OPEN', open: false });
    }, 1700);
  };

  return (
    <AnimatePresence>
      {state.plateSheetOpen && (
        <motion.div
          key="plate-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.14 } }}
          onClick={() => dispatch({ type: 'SET_PLATE_SHEET_OPEN', open: false })}
          className="fixed inset-0 z-50 bg-ink/35 flex items-end justify-center px-3 pb-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={isFinalBill ? 'Your Final Bill' : 'Your Plate itemized bill'}
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0, transition: { duration: 0.16 } }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] bg-diner-paper-raised border border-brass/50 shadow-paper-lifted paper-cut-b p-5 relative overflow-hidden"
          >
            {/* Perforated top receipt edge */}
            <div
              aria-hidden="true"
              className="flex items-center justify-between gap-2 text-[9.5px] font-sans font-bold tracking-[0.12em] uppercase text-brass pb-2 border-b border-dashed border-brass/40 whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-1.5">
                <ReceiptIcon className="w-3.5 h-3.5 text-diner-saffron shrink-0" />
                Servox Bistro • Table 04
              </span>
              <span>Bill #SVX-408</span>
            </div>

            {/* Header */}
            <div className="flex items-start justify-between pt-2.5 pb-2 border-b border-dashed border-brass/40">
              <div>
                <h2 className="fraunces-display text-2xl font-semibold text-ink">
                  {isFinalBill ? 'Final Table Bill' : 'Your Plate • Bill'}
                </h2>
                <p className="text-[11px] font-sans text-ink/60">
                  {cartCount} {cartCount === 1 ? 'item' : 'items'} • Inclusive of itemized taxes
                </p>
              </div>
              <button
                type="button"
                aria-label="Close plate bill"
                onClick={() => dispatch({ type: 'SET_PLATE_SHEET_OPEN', open: false })}
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-full text-ink/70 hover:text-ink"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Column headings */}
            {entries.length > 0 && (
              <div className="grid grid-cols-[1fr_auto_auto] gap-3 pt-2.5 pb-1 text-[10px] font-sans font-bold uppercase tracking-[0.1em] text-ink/55 border-b border-brass/25">
                <span>Item &amp; Rate</span>
                <span className="text-center w-20">Qty</span>
                <span className="text-right w-14">Amt</span>
              </div>
            )}

            {/* Itemized bill rows */}
            <div className="my-1 max-h-[32dvh] overflow-y-auto no-scrollbar divide-y divide-dashed divide-brass/25">
              {entries.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="font-serif italic text-lg text-ink/80">
                    Your plate is waiting.
                  </p>
                  <p className="text-xs text-ink/60 mt-1">
                    Speak an order or browse our visual menu to generate your bill.
                  </p>
                </div>
              ) : (
                entries.map(({ dish, qty }) => (
                  <div
                    key={dish.id}
                    className="py-2.5 grid grid-cols-[1fr_auto_auto] items-center gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <DietaryMark veg={dish.veg} className="w-3.5 h-3.5 shrink-0" />
                        <span className="font-serif font-semibold text-sm text-ink truncate">
                          {dish.name}
                        </span>
                      </div>
                      {state.dishNotes[dish.id] && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-turmeric/25 border border-brass/40 text-[9px] font-bold tracking-wider uppercase text-ink rounded">
                          {state.dishNotes[dish.id]}
                        </span>
                      )}
                      <p className="text-[11px] text-ink/60 tabular-price mt-0.5">
                        ₹{inr.format(dish.price)} × {qty}
                      </p>
                    </div>

                    <div className="inline-flex items-center rounded-full border border-brass/45 bg-diner-paper px-1 py-0.5">
                      <button
                        type="button"
                        aria-label={`Decrease ${dish.name}`}
                        onClick={() =>
                          dispatch({ type: 'UPDATE_CART', dishId: dish.id, delta: -1 })
                        }
                        className="w-7 h-7 flex items-center justify-center text-ink"
                      >
                        <MinusIcon className="w-3 h-3" />
                      </button>
                      <span className="px-1.5 text-xs font-bold tabular-price">{qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${dish.name}`}
                        onClick={() =>
                          dispatch({ type: 'UPDATE_CART', dishId: dish.id, delta: 1 })
                        }
                        className="w-7 h-7 flex items-center justify-center text-ink"
                      >
                        <PlusIcon className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="font-sans font-bold text-sm tabular-price w-14 text-right text-ink">
                      ₹{inr.format(dish.price * qty)}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Special Prices (replaces Recommendations with cut-down prices) */}
            {specialPriceDishes.length > 0 && (
              <div className="mt-2 pt-2.5 pb-1.5 border-t border-dashed border-brass/50">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-serif font-bold text-sm text-ink">
                    Special Prices
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-turmeric/20 border border-brass/40 text-[9.5px] font-bold uppercase tracking-wider text-ink">
                    Table Offer
                  </span>
                </div>
                <div className="space-y-1.5">
                  {specialPriceDishes.map((dish) => (
                    <div
                      key={`sp-${dish.id}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-brass/30 bg-diner-paper px-2.5 py-1.5"
                    >
                      <div className="min-w-0 flex items-center gap-1.5">
                        <DietaryMark veg={dish.veg} className="w-3 h-3 shrink-0" />
                        <span className="font-serif font-semibold text-xs text-ink truncate">
                          {dish.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] tabular-price line-through text-ink/45">
                          ₹{inr.format(dish.originalPrice!)}
                        </span>
                        <span className="text-xs font-extrabold tabular-price text-cardamom">
                          ₹{inr.format(dish.price)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            dispatch({ type: 'UPDATE_CART', dishId: dish.id, delta: 1 })
                          }
                          className="min-h-[28px] px-2.5 py-0.5 rounded-full bg-diner-saffron text-diner-paper text-[11px] font-bold active:scale-95 transition-transform"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bill Breakdown (Subtotal, CGST, SGST, Grand Total) — always shown in bill format */}
            <div className="mt-2 pt-2.5 pb-2 border-t border-dashed border-brass/50 space-y-1 text-xs font-sans">
              <div className="flex items-center justify-between text-ink/75">
                <span>Item Subtotal</span>
                <span className="tabular-price font-medium">₹{inr.format(cartTotal)}</span>
              </div>
              <div className="flex items-center justify-between text-ink/65">
                <span>CGST (2.5%)</span>
                <span className="tabular-price">₹{inr.format(cgst)}</span>
              </div>
              <div className="flex items-center justify-between text-ink/65">
                <span>SGST (2.5%)</span>
                <span className="tabular-price">₹{inr.format(sgst)}</span>
              </div>
              <div className="pt-2 mt-1.5 border-t border-dashed border-brass/50 flex items-center justify-between">
                <span className="font-serif font-bold text-base text-ink">
                  Grand Total
                </span>
                <span className="font-sans font-bold text-xl tabular-price text-ink">
                  ₹{inr.format(grandTotal)}
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="pt-3 border-t border-dashed border-brass/40 flex items-center justify-between gap-2">
              {entries.length === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: 'SET_PLATE_SHEET_OPEN', open: false });
                    dispatch({ type: 'SET_DRAWER_OPEN', open: true });
                  }}
                  className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-diner-saffron text-diner-paper font-sans font-semibold text-sm shadow-orb active:scale-95 transition-transform"
                >
                  Browse Visual Menu to Add Dishes
                </button>
              ) : isFinalBill ? (
                <>
                  <button
                    type="button"
                    onClick={() => triggerStamp('Order sent!')}
                    className="min-h-[44px] px-4 py-2 rounded-full border border-brass/60 bg-diner-paper text-ink font-sans font-semibold text-xs active:scale-95 transition-transform"
                  >
                    Send to Kitchen
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerStamp('Bill requested!')}
                    className="flex-1 min-h-[44px] px-5 py-2.5 rounded-full bg-diner-saffron text-diner-paper font-sans font-semibold text-sm shadow-orb active:scale-95 transition-transform"
                  >
                    Request Final Bill
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => triggerStamp('Bill requested!')}
                    className="min-h-[44px] px-4 py-2 rounded-full border border-brass/60 bg-diner-paper text-ink font-sans font-semibold text-xs active:scale-95 transition-transform"
                  >
                    Final Bill
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerStamp('Order sent!')}
                    className="flex-1 min-h-[44px] px-5 py-2.5 rounded-full bg-diner-saffron text-diner-paper font-sans font-semibold text-sm shadow-orb active:scale-95 transition-transform"
                  >
                    Send to Kitchen
                  </button>
                </>
              )}
            </div>

            {/* Simulated stamped confirmation overlay */}
            <AnimatePresence>
              {stampMessage && (
                <motion.div
                  initial={{ opacity: 0, scale: 1.5, rotate: -18 }}
                  animate={{ opacity: 1, scale: 1, rotate: -10 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  className="absolute inset-0 bg-diner-paper-raised/90 flex items-center justify-center pointer-events-none"
                >
                  <div className="px-5 py-2.5 border-4 border-double border-cardamom text-cardamom font-serif font-bold text-2xl uppercase tracking-wider shadow-sm">
                    {stampMessage}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
