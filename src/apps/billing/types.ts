export type BillState = 'running' | 'final' | 'vacant' | 'settled';

export type PaymentMode = 'UPI' | 'Card' | 'Cash' | 'UPI / Card';

export interface LineItem {
  id: string;
  name: string;
  qty: number;
  unitPrice: number; // rupees
  modifiers: string[];
}

export interface LastBill {
  amount: number; // rupees
  paidVia: PaymentMode;
  paidAt: number; // epoch ms
}

export interface TableBill {
  id: number;
  label: string; // e.g. "Table 08"
  seats: number;
  state: BillState;
  covers: number;
  items: LineItem[];
  paymentMode: PaymentMode | null;
  billNumber: number | null;
  discountPct: 0 | 5 | 10;
  splitWays: 1 | 2 | 3 | 4;
  printed: boolean;
  seatedAt: number | null;
  lastBill: LastBill | null;
}

export interface BillingBreakdown {
  itemCount: number;
  grossSubtotalPaise: number;
  discountPaise: number;
  discountedSubtotalPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  totalGstPaise: number;
  preRoundTotalPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
  grandTotalRupees: number;
}

export interface SplitBreakdown {
  ways: 1 | 2 | 3 | 4;
  baseSharePaise: number;
  lastSharePaise: number;
  hasRemainder: boolean;
}

export interface ToastItem {
  id: string;
  tableId: number;
  message: string;
}
