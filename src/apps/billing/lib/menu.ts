import type { LineItem, PaymentMode } from '../types';

export interface MenuDish {
  name: string;
  price: number;
  isVeg: boolean;
  isDrink: boolean;
}

export const MOCK_MENU: readonly MenuDish[] = [
  { name: 'Cappuccino', price: 140, isVeg: true, isDrink: true },
  { name: 'Caramel Latte', price: 165, isVeg: true, isDrink: true },
  { name: 'Iced Americano', price: 130, isVeg: true, isDrink: true },
  { name: 'Cold Brew Coffee', price: 175, isVeg: true, isDrink: true },
  { name: 'Matcha Latte', price: 190, isVeg: true, isDrink: true },
  { name: 'Classic Cold Coffee', price: 155, isVeg: true, isDrink: true },
  { name: 'Hot Chocolate', price: 160, isVeg: true, isDrink: true },
  { name: 'Fresh Orange Juice', price: 135, isVeg: true, isDrink: true },
  { name: 'Berry Smoothie', price: 185, isVeg: true, isDrink: true },
  { name: 'Chamomile Tea', price: 110, isVeg: true, isDrink: true },
  { name: 'Avocado Toast', price: 240, isVeg: true, isDrink: false },
  { name: 'Eggs Benedict', price: 275, isVeg: false, isDrink: false },
  { name: 'Butter Croissant', price: 145, isVeg: true, isDrink: false },
  { name: 'Chocolate Croissant', price: 165, isVeg: true, isDrink: false },
  { name: 'Blueberry Pancakes', price: 235, isVeg: true, isDrink: false },
  { name: 'Belgian Waffles', price: 225, isVeg: true, isDrink: false },
  { name: 'Brioche French Toast', price: 220, isVeg: true, isDrink: false },
  { name: 'Cinnamon Roll', price: 150, isVeg: true, isDrink: false },
  { name: 'Granola Yogurt Bowl', price: 210, isVeg: true, isDrink: false },
  { name: 'Herb Cheese Omelette', price: 195, isVeg: false, isDrink: false },
  { name: 'Shakshuka Toast', price: 245, isVeg: false, isDrink: false },
  { name: 'Bagel & Cream Cheese', price: 170, isVeg: true, isDrink: false },
  { name: 'Club Sandwich', price: 260, isVeg: false, isDrink: false },
  { name: 'Grilled Cheese Panini', price: 215, isVeg: true, isDrink: false },
  { name: 'Pesto Chicken Panini', price: 275, isVeg: false, isDrink: false },
  { name: 'Caprese Focaccia', price: 230, isVeg: true, isDrink: false },
  { name: 'Smoked Salmon Bagel', price: 310, isVeg: false, isDrink: false },
  { name: 'Crispy Chicken Wrap', price: 245, isVeg: false, isDrink: false },
  { name: 'Mushroom Bruschetta', price: 205, isVeg: true, isDrink: false },
  { name: 'Truffle Parmesan Fries', price: 185, isVeg: true, isDrink: false },
  { name: 'Loaded Cafe Nachos', price: 220, isVeg: true, isDrink: false },
  { name: 'Classic Caesar Salad', price: 235, isVeg: false, isDrink: false },
  { name: 'Quinoa Avocado Bowl', price: 265, isVeg: true, isDrink: false },
  { name: 'Spinach Ricotta Quiche', price: 225, isVeg: true, isDrink: false },
  { name: 'Pesto Penne Pasta', price: 285, isVeg: true, isDrink: false },
  { name: 'Creamy Alfredo Pasta', price: 295, isVeg: true, isDrink: false },
  { name: 'Arrabbiata Rigatoni', price: 275, isVeg: true, isDrink: false },
  { name: 'Margherita Flatbread', price: 250, isVeg: true, isDrink: false },
  { name: 'Tiramisu Slice', price: 215, isVeg: true, isDrink: false },
  { name: 'New York Cheesecake', price: 225, isVeg: true, isDrink: false },
  { name: 'Warm Walnut Brownie', price: 175, isVeg: true, isDrink: false },
  { name: 'Dark Chocolate Mousse', price: 185, isVeg: true, isDrink: false },
  { name: 'Blueberry Muffin', price: 130, isVeg: true, isDrink: false },
  { name: 'Red Velvet Cupcake', price: 145, isVeg: true, isDrink: false },
] as const;

export const MODIFIERS = [
  'Less Spicy',
  'Extra Spicy',
  'Gluten-Free',
  'Vegan',
  'Extra Cheese',
] as const;

export const PAYMENT_MODE_REQUESTS: readonly PaymentMode[] = [
  'UPI',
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
      : (['Less Spicy', 'Extra Spicy', 'Gluten-Free', 'Extra Cheese'] as const);
    modifiers.push(allowed[Math.floor(Math.random() * allowed.length)]);
  }

  const qty = dish.price <= 165 ? Math.floor(Math.random() * 2) + 1 : Math.random() < 0.3 ? 2 : 1;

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
