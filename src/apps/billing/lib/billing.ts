import type {
  BillingBreakdown,
  LineItem,
  SplitBreakdown,
  TableBill,
} from '../types';

export const BASE_DOCUMENT_TITLE = 'Servox • Cashier & Billing Ledger';

/**
 * Pure integer-paise billing math for Indian GST (5% = 2.5% CGST + 2.5% SGST).
 * Discount is applied to the gross subtotal before GST.
 * Odd paise in total GST are allocated to CGST; Grand Total is rounded to nearest whole rupee.
 */
export function calculateBillBreakdown(
  items: readonly LineItem[],
  discountPct: 0 | 5 | 10 = 0
): BillingBreakdown {
  let itemCount = 0;
  let grossSubtotalPaise = 0;

  for (const item of items) {
    itemCount += item.qty;
    grossSubtotalPaise += item.qty * Math.round(item.unitPrice * 100);
  }

  const discountPaise =
    discountPct > 0 ? Math.round((grossSubtotalPaise * discountPct) / 100) : 0;
  const discountedSubtotalPaise = grossSubtotalPaise - discountPaise;

  const totalGstPaise = Math.round((discountedSubtotalPaise * 5) / 100);
  const sgstPaise = Math.floor(totalGstPaise / 2);
  const cgstPaise = totalGstPaise - sgstPaise;

  const preRoundTotalPaise = discountedSubtotalPaise + totalGstPaise;
  const grandTotalRupees = Math.round(preRoundTotalPaise / 100);
  const grandTotalPaise = grandTotalRupees * 100;
  const roundOffPaise = grandTotalPaise - preRoundTotalPaise;

  return {
    itemCount,
    grossSubtotalPaise,
    discountPaise,
    discountedSubtotalPaise,
    cgstPaise,
    sgstPaise,
    totalGstPaise,
    preRoundTotalPaise,
    roundOffPaise,
    grandTotalPaise,
    grandTotalRupees,
  };
}

/**
 * Splits grand total across 1..4 ways in integer paise.
 * Any remainder paise are absorbed by the final share so parts sum exactly to grandTotalPaise.
 */
export function calculateSplitBreakdown(
  grandTotalPaise: number,
  ways: 1 | 2 | 3 | 4
): SplitBreakdown {
  if (ways <= 1) {
    return {
      ways: 1,
      baseSharePaise: grandTotalPaise,
      lastSharePaise: grandTotalPaise,
      hasRemainder: false,
    };
  }

  const baseSharePaise = Math.floor(grandTotalPaise / ways);
  const lastSharePaise = grandTotalPaise - baseSharePaise * (ways - 1);

  return {
    ways,
    baseSharePaise,
    lastSharePaise,
    hasRemainder: lastSharePaise !== baseSharePaise,
  };
}

export function deriveLedgerCounts(tables: readonly TableBill[]): {
  runningCount: number;
  finalCount: number;
} {
  let runningCount = 0;
  let finalCount = 0;

  for (const table of tables) {
    if (table.state === 'running') {
      runningCount += 1;
    } else if (table.state === 'final') {
      finalCount += 1;
    }
  }

  return { runningCount, finalCount };
}

export function deriveDocumentTitle(finalCount: number): string {
  return finalCount > 0
    ? `(${finalCount}) ${BASE_DOCUMENT_TITLE}`
    : BASE_DOCUMENT_TITLE;
}

/*
 * Inline sanity checks (verified in pure integer paise):
 * 1) Table 08 seed: 2*310 + 1*380 + 3*65 + 2*88 = 620 + 380 + 195 + 176 = ₹1,371 (137100 paise)
 *    5% GST = 6855 paise -> CGST 3428 paise (₹34.28), SGST 3427 paise (₹34.27)
 *    Pre-round = 143955 paise -> Grand Total = ₹1,440 (144000 paise), Round-off = +45 paise (+₹0.45)
 * 2) 2-way split of ₹1,440 (144000 paise): baseSharePaise = 72000, lastSharePaise = 72000, sum = 144000.
 * 3) 3-way split of ₹1,000 (100000 paise): baseSharePaise = 33333, lastSharePaise = 33334, sum = 100000.
 */
