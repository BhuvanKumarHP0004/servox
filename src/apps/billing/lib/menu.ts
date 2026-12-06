import type { LineItem, PaymentMode } from '../types';

export interface MenuDish {
  name: string;
  price: number;
  isVeg: boolean;
  isDrink: boolean;
}

export const MOCK_MENU: readonly MenuDish[] = [
  { name: 'Paneer Tikka', price: 310, isVeg: true, isDrink: false },
  { name: 'Butter Chicken', price: 380, isVeg: false, isDrink: false },
  { name: 'Dal Makhani', price: 290, isVeg: true, isDrink: false },
  { name: 'Garlic Naan', price: 65, isVeg: true, isDrink: false },
  { name: 'Butter Naan', price: 55, isVeg: true, isDrink: false },
  { name: 'Jeera Rice', price: 180, isVeg: true, isDrink: false },
  { name: 'Masala Dosa', price: 160, isVeg: true, isDrink: false },
  { name: 'Idli Sambar', price: 120, isVeg: true, isDrink: false },
  { name: 'Veg Biryani', price: 260, isVeg: true, isDrink: false },
  { name: 'Mango Lassi', price: 88, isVeg: true, isDrink: true },
  { name: 'Filter Coffee', price: 70, isVeg: true, isDrink: true },
  { name: 'Masala Chai', price: 50, isVeg: true, isDrink: true },
] as const;

export const MODIFIERS = [
  'Less Spicy',
  'Extra Spicy',
  'No Onion',
  'Jain',
] as const;

export const PAYMENT_MODE_REQUESTS: readonly PaymentMode[] = [
  'UPI Requested'.replace(' Requested', '') as PaymentMode,
  'Card',
  'Cash',
  'UPI / Card',
];

export function formatPaymentRequestTag(mode: PaymentMode | null): string {
  if (!mode) return 'Payment Pending';
  return `${mode} Requested`;
}

let lineSeq = 1000;
export function nextLineItemId(prefix = 'item'): string {
  lineSeq += 1;
  return `${prefix}-${lineSeq}`;
}

export function pickRandomMenuItem(excludeNames: readonly string[] = []): LineItem {
  const pool = MOCK_MENU.filter((dish) => !excludeNames.includes(dish.name));
  const candidates = pool.length > 0 ? pool : MOCK_MENU;
  const dish = candidates[Math.floor(Math.random() * candidates.length)];

  const modifiers: string[] = [];
  if (!dish.isDrink && Math.random() < 0.42) {
    const allowed = dish.isVeg
      ? MODIFIERS
      : (['Less Spicy', 'Extra Spicy', 'No Onion'] as const);
    modifiers.push(allowed[Math.floor(Math.random() * allowed.length)]);
  }

  const qty = dish.price <= 90 ? Math.floor(Math.random() * 2) + 1 : Math.random() < 0.3 ? 2 : 1;

  return {
    id: nextLineItemId('sim'),
    name: dish.name,
    qty,
    unitPrice: dish.price,
    modifiers,
  };
}

export function generateMockItems(
  count: number,
  excludeNames: readonly string[] = []
): LineItem[] {
  const chosen: LineItem[] = [];
  const used = new Set(excludeNames);

  for (let i = 0; i < count; i += 1) {
    const item = pickRandomMenuItem(Array.from(used));
    used.add(item.name);
    chosen.push(item);
  }
  return chosen;
}
