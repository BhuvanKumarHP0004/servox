import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import {
  confirmBackendOrder,
  createBackendWaiterTask,
  fetchTableBill,
  formatTableLabel,
  type ApiTableBill,
} from '../../../lib/servoxApi';
import { useServox } from '../../store/useServox';
import { CloseIcon, DietaryMark, MinusIcon, PlusIcon, ReceiptIcon } from '../common/Icons';

const inr = new Intl.NumberFormat('en-IN');

export function PlateSheet() {
  const { state, dispatch, cartCount, cartTotal } = useServox();
  const [stampMessage, setStampMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [serverBill, setServerBill] = useState<ApiTableBill | null>(null);

  const loadServerBill = useCallback(async () => {
    try {
      const bill = await fetchTableBill(state.tableNumber);
      setServerBill(bill);
    } catch {
      // Offline / fail-open: rely on local cart breakdown
    }
  }, [state.tableNumber]);

  useEffect(() => {
    if (!state.plateSheetOpen) return;
    setErrorMessage(null);
    void loadServerBill();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dispatch({ type: 'SET_PLATE_SHEET_OPEN', open: false });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, loadServerBill, state.plateSheetOpen]);

  const entries = Object.entries(state.cart)
    .filter(([, qty]) => qty > 0)
    .map(([dishId, qty]) => {
      const dish = state.menuItems.find((d) => d.id === dishId);
      return dish ? { dish, qty } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const serverItems = serverBill?.items ?? [];
  const serverSubtotal = serverBill?.subtotal_inr ?? 0;
  const combinedSubtotal = cartTotal + serverSubtotal;
  const cgst = Math.round(combinedSubtotal * 0.025);
  const sgst = Math.round(combinedSubtotal * 0.025);
  const grandTotal = combinedSubtotal + cgst + sgst;
  const totalItemCount =
    cartCount + serverItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const hasAnyBillableItem = entries.length > 0 || serverItems.length > 0;
  const isFinalBill = state.plateSheetMode === 'final-bill';
  const latestOrderId =
    serverBill && serverBill.active_orders.length > 0
      ? serverBill.active_orders[serverBill.active_orders.length - 1]
      : null;

  const showStampAndClose = (message: string) => {
    setStampMessage(message);
    window.setTimeout(() => {
      setStampMessage(null);
      dispatch({ type: 'SET_PLATE_SHEET_OPEN', open: false });
    }, 1700);
  };

  const confirmCartItemsIfNeeded = async () => {
    if (entries.length === 0) return null;
    const payloadItems = entries
      .filter((entry) => typeof entry.dish.menuItemId === 'number' && entry.dish.menuItemId > 0)
      .map((entry) => ({
        menu_item_id: entry.dish.menuItemId as number,
        quantity: entry.qty,
        modifiers: state.dishNotes[entry.dish.id] || '',
      }));

    if (payloadItems.length === 0) {
      return null;
    }

    const res = await confirmBackendOrder({
      table_number: state.tableNumber,
      items: payloadItems,
      notes: 'Ordered via Diner Voice Menu',
    });
    dispatch({ type: 'CLEAR_CART' });
    await loadServerBill();
    return res;
  };

  const handleSendToKitchen = async () => {
    if (entries.length === 0 || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const confirmed = await confirmCartItemsIfNeeded();
      if (!confirmed) {
        dispatch({ type: 'CLEAR_CART' });
      }
      showStampAndClose(confirmed ? `Order #${confirmed.order_id} sent!` : 'Order sent!');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to send order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestFinalBill = async () => {
    if (!hasAnyBillableItem || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await confirmCartItemsIfNeeded();
      await createBackendWaiterTask({
        table_number: state.tableNumber,
        task_type: 'BILL_REQUEST',
        order_id: latestOrderId,
        priority: 'HIGH',
        notes: 'Guest requested final bill from Diner table',
      });
      showStampAndClose('Bill requested!');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to request bill');
    } finally {
      setSubmitting(false);
    }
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
                Servox Bistro • {formatTableLabel(state.tableNumber)}
              </span>
              <span>Bill #{latestOrderId ? `SVX-${latestOrderId}` : 'SVX-DRAFT'}</span>
            </div>

            {/* Header */}
            <div className="flex items-start justify-between pt-2.5 pb-2 border-b border-dashed border-brass/40">
              <div>
                <h2 className="fraunces-display text-2xl font-semibold text-ink">
                  {isFinalBill ? 'Final Table Bill' : 'Your Plate • Bill'}
                </h2>
                <p className="text-[11px] font-sans text-ink/60">
                  {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'} • Inclusive of itemized taxes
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

            {errorMessage && (
              <p className="mt-2 rounded border border-saffron/40 bg-saffron-wash px-2.5 py-1.5 text-xs font-medium text-saffron">
                {errorMessage}
              </p>
            )}

            {/* Column headings */}
            {hasAnyBillableItem && (
              <div className="grid grid-cols-[1fr_auto_auto] gap-3 pt-2.5 pb-1 text-[10px] font-sans font-bold uppercase tracking-[0.1em] text-ink/55 border-b border-brass/25">
                <span>Item &amp; Rate</span>
                <span className="text-center w-20">Qty</span>
                <span className="text-right w-14">Amt</span>
              </div>
            )}

            {/* Itemized bill rows */}
            <div className="my-1 max-h-[32dvh] overflow-y-auto no-scrollbar divide-y divide-dashed divide-brass/25">
              {!hasAnyBillableItem ? (
                <div className="py-8 text-center">
                  <p className="font-serif italic text-lg text-ink/80">
                    Your plate is waiting.
                  </p>
                  <p className="text-xs text-ink/60 mt-1">
                    Speak an order or browse our visual menu to generate your bill.
                  </p>
                </div>
              ) : (
                <>
                  {serverItems.map((item, idx) => (
                    <div
                      key={`placed-${item.order_id}-${item.menu_item_id}-${idx}`}
                      className="py-2.5 grid grid-cols-[1fr_auto_auto] items-center gap-3 opacity-90"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-serif font-semibold text-sm text-ink truncate">
                            {item.name}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-cardamom-wash border border-cardamom/30 text-[9px] font-bold uppercase tracking-wide text-cardamom shrink-0">
                            Kitchen #{item.order_id}
                          </span>
                        </div>
                        {item.modifiers && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-turmeric/25 border border-brass/40 text-[9px] font-bold tracking-wider uppercase text-ink rounded">
                            {item.modifiers}
                          </span>
                        )}
                        <p className="text-[11px] text-ink/60 tabular-price mt-0.5">
                          ₹{inr.format(item.unit_price_inr)} × {item.quantity}
                        </p>
                      </div>
                      <span className="w-20 text-center text-xs font-bold tabular-price text-ink/75">
                        {item.quantity}
                      </span>
                      <span className="font-sans font-bold text-sm tabular-price w-14 text-right text-ink">
                        ₹{inr.format(item.line_total_inr)}
                      </span>
                    </div>
                  ))}

                  {entries.map(({ dish, qty }) => (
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
                  ))}
                </>
              )}
            </div>

            {/* Bill Breakdown (Subtotal, CGST, SGST, Grand Total) — always shown in bill format */}
            <div className="mt-2 pt-2.5 pb-2 border-t border-dashed border-brass/50 space-y-1 text-xs font-sans">
              <div className="flex items-center justify-between text-ink/75">
                <span>Item Subtotal</span>
                <span className="tabular-price font-medium">₹{inr.format(combinedSubtotal)}</span>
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
              {!hasAnyBillableItem ? (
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
                  {entries.length > 0 && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleSendToKitchen()}
                      className="min-h-[44px] px-4 py-2 rounded-full border border-brass/60 bg-diner-paper text-ink font-sans font-semibold text-xs active:scale-95 transition-transform disabled:opacity-60"
                    >
                      {submitting ? 'Sending…' : 'Send to Kitchen'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleRequestFinalBill()}
                    className="flex-1 min-h-[44px] px-5 py-2.5 rounded-full bg-diner-saffron text-diner-paper font-sans font-semibold text-sm shadow-orb active:scale-95 transition-transform disabled:opacity-60"
                  >
                    {submitting ? 'Requesting…' : 'Request Final Bill'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleRequestFinalBill()}
                    className="min-h-[44px] px-4 py-2 rounded-full border border-brass/60 bg-diner-paper text-ink font-sans font-semibold text-xs active:scale-95 transition-transform disabled:opacity-60"
                  >
                    Final Bill
                  </button>
                  <button
                    type="button"
                    disabled={submitting || entries.length === 0}
                    onClick={() => void handleSendToKitchen()}
                    className="flex-1 min-h-[44px] px-5 py-2.5 rounded-full bg-diner-saffron text-diner-paper font-sans font-semibold text-sm shadow-orb active:scale-95 transition-transform disabled:opacity-60"
                  >
                    {submitting ? 'Sending…' : 'Send to Kitchen'}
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
