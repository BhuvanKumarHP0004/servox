import type { DishModifier, OrderItem, TableTicket } from '../types';

export const MOCK_MENU = [
  'Cappuccino',
  'Caramel Latte',
  'Iced Americano',
  'Cold Brew Coffee',
  'Matcha Latte',
  'Classic Cold Coffee',
  'Hot Chocolate',
  'Fresh Orange Juice',
  'Berry Smoothie',
  'Chamomile Tea',
  'Avocado Toast',
  'Eggs Benedict',
  'Butter Croissant',
  'Chocolate Croissant',
  'Blueberry Pancakes',
  'Belgian Waffles',
  'Brioche French Toast',
  'Cinnamon Roll',
  'Granola Yogurt Bowl',
  'Herb Cheese Omelette',
  'Shakshuka Toast',
  'Bagel & Cream Cheese',
  'Club Sandwich',
  'Grilled Cheese Panini',
  'Pesto Chicken Panini',
  'Caprese Focaccia',
  'Smoked Salmon Bagel',
  'Crispy Chicken Wrap',
  'Mushroom Bruschetta',
  'Truffle Parmesan Fries',
  'Loaded Cafe Nachos',
  'Classic Caesar Salad',
  'Quinoa Avocado Bowl',
  'Spinach Ricotta Quiche',
  'Pesto Penne Pasta',
  'Creamy Alfredo Pasta',
  'Arrabbiata Rigatoni',
  'Margherita Flatbread',
  'Tiramisu Slice',
  'New York Cheesecake',
  'Warm Walnut Brownie',
  'Dark Chocolate Mousse',
  'Blueberry Muffin',
  'Red Velvet Cupcake',
] as const;

export const DISH_MODIFIERS: readonly DishModifier[] = [
  'Less Spicy',
  'Extra Spicy',
  'Gluten-Free',
  'Vegan',
  'Extra Cheese',
] as const;

const NON_VEG_DISHES = new Set<string>([
  'Eggs Benedict',
  'Herb Cheese Omelette',
  'Shakshuka Toast',
  'Club Sandwich',
  'Pesto Chicken Panini',
  'Smoked Salmon Bagel',
  'Crispy Chicken Wrap',
  'Classic Caesar Salad',
]);

const BEVERAGE_DISHES = new Set<string>([
  'Cappuccino',
  'Caramel Latte',
  'Iced Americano',
  'Cold Brew Coffee',
  'Matcha Latte',
  'Classic Cold Coffee',
  'Hot Chocolate',
  'Fresh Orange Juice',
  'Berry Smoothie',
  'Chamomile Tea',
]);

export const TABLE_TILTS: readonly number[] = [
  -0.55, 0.48, -0.38, 0.62, 0.42, -0.64, 0.36, -0.48,
];

let itemCounter = 100;
export function createItemId(prefix = 'item'): string {
  itemCounter += 1;
  return `${prefix}-${itemCounter}`;
}

export function formatKotNumber(seq: number): string {
  return String(seq).padStart(4, '0');
}

export function formatTimeClock(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function formatOrderedTime(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function getElapsedMinutes(orderedAt: number, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - orderedAt) / 60_000));
}

export function formatElapsedMinutes(minutes: number): string {
  return `${String(minutes).padStart(2, '0')}m ago`;
}

function pickOptionalModifier(dishName: string): DishModifier | undefined {
  if (BEVERAGE_DISHES.has(dishName)) return undefined;
  if (Math.random() > 0.45) return undefined;
  if (NON_VEG_DISHES.has(dishName)) {
    const nonVegSafe: DishModifier[] = ['Less Spicy', 'Extra Spicy', 'Gluten-Free', 'Extra Cheese'];
    return nonVegSafe[Math.floor(Math.random() * nonVegSafe.length)];
  }
  return DISH_MODIFIERS[Math.floor(Math.random() * DISH_MODIFIERS.length)];
}

export function generateRandomOrderItems(
  count: number,
  excludeNames: string[] = []
): OrderItem[] {
  const pool = MOCK_MENU.filter((name) => !excludeNames.includes(name));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((name) => ({
    id: createItemId('voice'),
    name,
    quantity: Math.floor(Math.random() * 3) + 1,
    modifier: pickOptionalModifier(name),
  }));
}

export function createInitialSeedTables(nowMs: number): {
  tables: TableTicket[];
  nextKotSequence: number;
} {
  const tables: TableTicket[] = [
    {
      tableNumber: 1,
      tableLabel: '01',
      kotNumber: '0408',
      status: 'clear',
      tiltDeg: TABLE_TILTS[0],
      items: [],
      orderedAt: null,
    },
    {
      tableNumber: 2,
      tableLabel: '02',
      kotNumber: '0413',
      status: 'ordering',
      tiltDeg: TABLE_TILTS[1],
      items: [
        { id: 'seed-t2-1', name: 'Avocado Toast', quantity: 2, modifier: 'Gluten-Free' },
        { id: 'seed-t2-2', name: 'Caramel Latte', quantity: 2 },
      ],
      orderedAt: null,
    },
    {
      tableNumber: 3,
      tableLabel: '03',
      kotNumber: '0412',
      status: 'placed',
      tiltDeg: TABLE_TILTS[2],
      orderedAt: nowMs - 4 * 60_000,
      items: [
        { id: 'seed-t3-1', name: 'Grilled Cheese Panini', quantity: 2, modifier: 'Extra Cheese' },
        { id: 'seed-t3-2', name: 'Butter Croissant', quantity: 2 },
        { id: 'seed-t3-3', name: 'Cappuccino', quantity: 1 },
      ],
    },
    {
      tableNumber: 4,
      tableLabel: '04',
      kotNumber: '0407',
      status: 'clear',
      tiltDeg: TABLE_TILTS[3],
      items: [],
      orderedAt: null,
    },
    {
      tableNumber: 5,
      tableLabel: '05',
      kotNumber: '0411',
      status: 'placed',
      tiltDeg: TABLE_TILTS[4],
      orderedAt: nowMs - 9 * 60_000,
      items: [
        { id: 'seed-t5-1', name: 'Eggs Benedict', quantity: 1 },
        { id: 'seed-t5-2', name: 'Margherita Flatbread', quantity: 1, modifier: 'Extra Spicy' },
        { id: 'seed-t5-3', name: 'Truffle Parmesan Fries', quantity: 1 },
        { id: 'seed-t5-4', name: 'Cold Brew Coffee', quantity: 2 },
      ],
    },
    {
      tableNumber: 6,
      tableLabel: '06',
      kotNumber: '0406',
      status: 'clear',
      tiltDeg: TABLE_TILTS[5],
      items: [],
      orderedAt: null,
    },
    {
      tableNumber: 7,
      tableLabel: '07',
      kotNumber: '0410',
      status: 'placed',
      tiltDeg: TABLE_TILTS[6],
      orderedAt: nowMs - 17 * 60_000,
      items: [
        { id: 'seed-t7-1', name: 'Arrabbiata Rigatoni', quantity: 2, modifier: 'Vegan' },
        { id: 'seed-t7-2', name: 'Crispy Chicken Wrap', quantity: 2, modifier: 'Less Spicy' },
        { id: 'seed-t7-3', name: 'Blueberry Pancakes', quantity: 1 },
      ],
    },
    {
      tableNumber: 8,
      tableLabel: '08',
      kotNumber: '0405',
      status: 'clear',
      tiltDeg: TABLE_TILTS[7],
      items: [],
      orderedAt: null,
    },
  ];

  return { tables, nextKotSequence: 414 };
}
