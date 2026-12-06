import type { DishModifier, OrderItem, TableTicket } from '../types';

export const MOCK_MENU = [
  'Paneer Tikka',
  'Butter Chicken',
  'Dal Makhani',
  'Garlic Naan',
  'Butter Naan',
  'Jeera Rice',
  'Masala Dosa',
  'Idli Sambar',
  'Veg Biryani',
  'Mango Lassi',
  'Filter Coffee',
  'Masala Chai',
] as const;

export const DISH_MODIFIERS: readonly DishModifier[] = [
  'Less Spicy',
  'Extra Spicy',
  'No Onion',
  'Jain',
  'Vegan',
] as const;

const VEGETARIAN_DISHES = new Set<string>([
  'Paneer Tikka',
  'Dal Makhani',
  'Garlic Naan',
  'Butter Naan',
  'Jeera Rice',
  'Masala Dosa',
  'Idli Sambar',
  'Veg Biryani',
]);

const BEVERAGE_DISHES = new Set<string>([
  'Mango Lassi',
  'Filter Coffee',
  'Masala Chai',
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
  if (!VEGETARIAN_DISHES.has(dishName)) {
    const meatSafe: DishModifier[] = ['Less Spicy', 'Extra Spicy', 'No Onion'];
    return meatSafe[Math.floor(Math.random() * meatSafe.length)];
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
        { id: 'seed-t2-1', name: 'Masala Dosa', quantity: 2, modifier: 'Extra Spicy' },
        { id: 'seed-t2-2', name: 'Masala Chai', quantity: 2 },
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
        { id: 'seed-t3-1', name: 'Paneer Tikka', quantity: 2, modifier: 'Less Spicy' },
        { id: 'seed-t3-2', name: 'Garlic Naan', quantity: 2 },
        { id: 'seed-t3-3', name: 'Filter Coffee', quantity: 1 },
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
        { id: 'seed-t5-1', name: 'Butter Chicken', quantity: 1 },
        { id: 'seed-t5-2', name: 'Butter Naan', quantity: 3 },
        { id: 'seed-t5-3', name: 'Jeera Rice', quantity: 1, modifier: 'No Onion' },
        { id: 'seed-t5-4', name: 'Mango Lassi', quantity: 2 },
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
        { id: 'seed-t7-1', name: 'Dal Makhani', quantity: 2, modifier: 'Jain' },
        { id: 'seed-t7-2', name: 'Veg Biryani', quantity: 2, modifier: 'Extra Spicy' },
        { id: 'seed-t7-3', name: 'Idli Sambar', quantity: 1 },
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
