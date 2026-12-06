import type { OrderLine, TableData, ZoneMeta } from '../types';

export const ZONES: readonly ZoneMeta[] = [
  { id: 'indoor-a', title: 'Indoor A', sectionId: 'zone-indoor-a' },
  { id: 'out', title: 'Out', sectionId: 'zone-out' },
  { id: 'terrace', title: 'Terrace', sectionId: 'zone-terrace' },
] as const;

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

export const MODIFIERS = ['Less Spicy', 'Extra Spicy', 'Gluten-Free', 'Vegan', 'Extra Cheese'] as const;

const NON_VEG_MENU = new Set<string>([
  'Eggs Benedict',
  'Herb Cheese Omelette',
  'Shakshuka Toast',
  'Club Sandwich',
  'Pesto Chicken Panini',
  'Smoked Salmon Bagel',
  'Crispy Chicken Wrap',
  'Classic Caesar Salad',
]);

const DRINK_MENU = new Set<string>([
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

let lineSeq = 500;
export function nextOrderLineId(prefix = 'line'): string {
  lineSeq += 1;
  return `${prefix}-${lineSeq}`;
}

export function generateVoiceOrderLines(count: number, excludeNames: string[] = []): OrderLine[] {
  const pool = MOCK_MENU.filter((m) => !excludeNames.includes(m));
  const picked = [...pool].sort(() => Math.random() - 0.5).slice(0, count);
  return picked.map((name) => {
    const mods: string[] = [];
    if (!DRINK_MENU.has(name) && Math.random() < 0.45) {
      if (NON_VEG_MENU.has(name)) {
        const nonVegSafe = ['Less Spicy', 'Extra Spicy', 'Gluten-Free', 'Extra Cheese'];
        mods.push(nonVegSafe[Math.floor(Math.random() * nonVegSafe.length)]);
      } else {
        mods.push(MODIFIERS[Math.floor(Math.random() * MODIFIERS.length)]);
      }
    }
    return { id: nextOrderLineId('voice'), qty: Math.floor(Math.random() * 2) + 1, name, modifiers: mods };
  });
}

function todayAtTime(baseNowMs: number, hours: number, minutes: number): number {
  const d = new Date(baseNowMs);
  d.setHours(hours, minutes, 0, 0);
  if (d.getTime() > baseNowMs) d.setDate(d.getDate() - 1);
  return d.getTime();
}

export function createSeedTables(nowMs: number): TableData[] {
  return [
    {
      id: 1, label: 'Table 01', zone: 'indoor-a', state: 'normal', seats: 2, covers: 2,
      seatedAt: nowMs - 22 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't1-1', qty: 2, name: 'Avocado Toast', modifiers: ['Gluten-Free'] },
        { id: 't1-2', qty: 1, name: 'Cappuccino', modifiers: [] },
        { id: 't1-3', qty: 1, name: 'Butter Croissant', modifiers: [] },
        { id: 't1-4', qty: 1, name: 'Caramel Latte', modifiers: [] },
      ],
    },
    {
      id: 2, label: 'Table 02', zone: 'indoor-a', state: 'normal', seats: 4, covers: 3,
      seatedAt: nowMs - 18 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't2-1', qty: 1, name: 'Eggs Benedict', modifiers: [] },
        { id: 't2-2', qty: 2, name: 'Chocolate Croissant', modifiers: [] },
        { id: 't2-3', qty: 1, name: 'Quinoa Avocado Bowl', modifiers: ['Vegan'] },
      ],
    },
    {
      id: 3, label: 'Table 03', zone: 'indoor-a', state: 'ordering', seats: 4, covers: 4,
      seatedAt: nowMs - 4 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't3-1', qty: 2, name: 'Grilled Cheese Panini', modifiers: ['Extra Cheese'] },
        { id: 't3-2', qty: 2, name: 'Berry Smoothie', modifiers: [] },
      ],
    },
    {
      id: 4, label: 'Table 04', zone: 'indoor-a', state: 'normal', seats: 4, covers: 4,
      seatedAt: nowMs - 35 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't4-1', qty: 2, name: 'Margherita Flatbread', modifiers: ['Extra Spicy'] },
        { id: 't4-2', qty: 1, name: 'Arrabbiata Rigatoni', modifiers: ['Less Spicy'] },
        { id: 't4-3', qty: 2, name: 'Mushroom Bruschetta', modifiers: [] },
        { id: 't4-4', qty: 1, name: 'Pesto Penne Pasta', modifiers: [] },
        { id: 't4-5', qty: 2, name: 'Classic Cold Coffee', modifiers: [] },
        { id: 't4-6', qty: 1, name: 'Cappuccino', modifiers: [] },
      ],
    },
    {
      id: 5, label: 'Table 05', zone: 'indoor-a', state: 'normal', seats: 4, covers: 0,
      seatedAt: null, lastServedAt: todayAtTime(nowMs, 11, 48), billAmount: null, vacant: true, items: [],
    },
    {
      id: 6, label: 'Table 06', zone: 'indoor-a', state: 'normal', seats: 2, covers: 2,
      seatedAt: nowMs - 9 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't6-1', qty: 1, name: 'Caprese Focaccia', modifiers: ['Gluten-Free'] },
        { id: 't6-2', qty: 1, name: 'Truffle Parmesan Fries', modifiers: [] },
        { id: 't6-3', qty: 2, name: 'Matcha Latte', modifiers: [] },
      ],
    },
    {
      id: 7, label: 'Table 07', zone: 'out', state: 'normal', seats: 6, covers: 5,
      seatedAt: nowMs - 41 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't7-1', qty: 2, name: 'Crispy Chicken Wrap', modifiers: [] },
        { id: 't7-2', qty: 1, name: 'Loaded Cafe Nachos', modifiers: ['Less Spicy'] },
        { id: 't7-3', qty: 2, name: 'Truffle Parmesan Fries', modifiers: [] },
        { id: 't7-4', qty: 2, name: 'Cold Brew Coffee', modifiers: [] },
        { id: 't7-5', qty: 1, name: 'Margherita Flatbread', modifiers: [] },
        { id: 't7-6', qty: 1, name: 'New York Cheesecake', modifiers: [] },
        { id: 't7-7', qty: 1, name: 'Blueberry Pancakes', modifiers: [] },
        { id: 't7-8', qty: 2, name: 'Iced Americano', modifiers: [] },
        { id: 't7-9', qty: 1, name: 'Warm Walnut Brownie', modifiers: [] },
      ],
    },
    {
      id: 8, label: 'Table 08', zone: 'out', state: 'normal', seats: 4, covers: 4,
      seatedAt: nowMs - 52 * 60_000, lastServedAt: null, billAmount: 1365, vacant: false,
      items: [
        { id: 't8-1', qty: 2, name: 'Pesto Penne Pasta', modifiers: ['Extra Cheese'] },
        { id: 't8-2', qty: 1, name: 'Club Sandwich', modifiers: [] },
        { id: 't8-3', qty: 2, name: 'Classic Cold Coffee', modifiers: [] },
        { id: 't8-4', qty: 1, name: 'Hot Chocolate', modifiers: [] },
      ],
    },
    {
      id: 9, label: 'Table 09', zone: 'out', state: 'normal', seats: 2, covers: 0,
      seatedAt: null, lastServedAt: null, billAmount: null, vacant: true, items: [],
    },
    {
      id: 10, label: 'Table 10', zone: 'terrace', state: 'normal', seats: 2, covers: 2,
      seatedAt: nowMs - 14 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't10-1', qty: 2, name: 'Belgian Waffles', modifiers: [] },
        { id: 't10-2', qty: 2, name: 'Cappuccino', modifiers: [] },
      ],
    },
    {
      id: 11, label: 'Table 11', zone: 'terrace', state: 'collect', seats: 4, covers: 3,
      seatedAt: nowMs - 11 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't11-1', qty: 1, name: 'Pesto Chicken Panini', modifiers: ['Extra Spicy'] },
        { id: 't11-2', qty: 2, name: 'Brioche French Toast', modifiers: [] },
        { id: 't11-3', qty: 1, name: 'Tiramisu Slice', modifiers: [] },
      ],
    },
    {
      id: 12, label: 'Table 12', zone: 'terrace', state: 'normal', seats: 6, covers: 0,
      seatedAt: null, lastServedAt: todayAtTime(nowMs, 12, 20), billAmount: null, vacant: true, items: [],
    },
  ];
}
