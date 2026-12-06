import type { OrderLine, TableData, ZoneMeta } from '../types';

export const ZONES: readonly ZoneMeta[] = [
  { id: 'indoor-a', title: 'Indoor A', sectionId: 'zone-indoor-a' },
  { id: 'out', title: 'Out', sectionId: 'zone-out' },
  { id: 'terrace', title: 'Terrace', sectionId: 'zone-terrace' },
] as const;

export const MOCK_MENU = [
  'Paneer Tikka', 'Butter Chicken', 'Dal Makhani', 'Garlic Naan',
  'Butter Naan', 'Jeera Rice', 'Masala Dosa', 'Idli Sambar',
  'Veg Biryani', 'Mango Lassi', 'Filter Coffee', 'Masala Chai',
] as const;

export const MODIFIERS = ['Less Spicy', 'Extra Spicy', 'No Onion', 'Jain'] as const;

const VEG_MENU = new Set<string>([
  'Paneer Tikka', 'Dal Makhani', 'Garlic Naan', 'Butter Naan',
  'Jeera Rice', 'Masala Dosa', 'Idli Sambar', 'Veg Biryani',
]);

const DRINK_MENU = new Set<string>(['Mango Lassi', 'Filter Coffee', 'Masala Chai']);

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
      if (VEG_MENU.has(name)) {
        mods.push(MODIFIERS[Math.floor(Math.random() * MODIFIERS.length)]);
      } else {
        const meatSafe = ['Less Spicy', 'Extra Spicy', 'No Onion'];
        mods.push(meatSafe[Math.floor(Math.random() * meatSafe.length)]);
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
        { id: 't1-1', qty: 2, name: 'Masala Dosa', modifiers: ['Less Spicy'] },
        { id: 't1-2', qty: 1, name: 'Filter Coffee', modifiers: [] },
        { id: 't1-3', qty: 1, name: 'Idli Sambar', modifiers: [] },
        { id: 't1-4', qty: 1, name: 'Masala Chai', modifiers: [] },
      ],
    },
    {
      id: 2, label: 'Table 02', zone: 'indoor-a', state: 'normal', seats: 4, covers: 3,
      seatedAt: nowMs - 18 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't2-1', qty: 1, name: 'Butter Chicken', modifiers: ['Less Spicy'] },
        { id: 't2-2', qty: 2, name: 'Garlic Naan', modifiers: [] },
        { id: 't2-3', qty: 1, name: 'Jeera Rice', modifiers: ['No Onion'] },
      ],
    },
    {
      id: 3, label: 'Table 03', zone: 'indoor-a', state: 'ordering', seats: 4, covers: 4,
      seatedAt: nowMs - 4 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't3-1', qty: 2, name: 'Paneer Tikka', modifiers: ['Less Spicy'] },
        { id: 't3-2', qty: 2, name: 'Mango Lassi', modifiers: [] },
      ],
    },
    {
      id: 4, label: 'Table 04', zone: 'indoor-a', state: 'normal', seats: 4, covers: 4,
      seatedAt: nowMs - 35 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't4-1', qty: 2, name: 'Paneer Tikka', modifiers: ['Extra Spicy'] },
        { id: 't4-2', qty: 1, name: 'Dal Makhani', modifiers: ['Jain'] },
        { id: 't4-3', qty: 3, name: 'Garlic Naan', modifiers: [] },
        { id: 't4-4', qty: 1, name: 'Jeera Rice', modifiers: [] },
        { id: 't4-5', qty: 2, name: 'Mango Lassi', modifiers: [] },
        { id: 't4-6', qty: 1, name: 'Filter Coffee', modifiers: [] },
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
        { id: 't6-1', qty: 1, name: 'Veg Biryani', modifiers: ['No Onion'] },
        { id: 't6-2', qty: 1, name: 'Butter Naan', modifiers: [] },
        { id: 't6-3', qty: 2, name: 'Masala Chai', modifiers: [] },
      ],
    },
    {
      id: 7, label: 'Table 07', zone: 'out', state: 'normal', seats: 6, covers: 5,
      seatedAt: nowMs - 41 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't7-1', qty: 2, name: 'Butter Chicken', modifiers: [] },
        { id: 't7-2', qty: 1, name: 'Dal Makhani', modifiers: ['Less Spicy'] },
        { id: 't7-3', qty: 4, name: 'Garlic Naan', modifiers: [] },
        { id: 't7-4', qty: 2, name: 'Butter Naan', modifiers: [] },
        { id: 't7-5', qty: 2, name: 'Jeera Rice', modifiers: [] },
        { id: 't7-6', qty: 1, name: 'Paneer Tikka', modifiers: ['Extra Spicy'] },
        { id: 't7-7', qty: 3, name: 'Mango Lassi', modifiers: [] },
        { id: 't7-8', qty: 1, name: 'Masala Chai', modifiers: [] },
        { id: 't7-9', qty: 1, name: 'Filter Coffee', modifiers: [] },
      ],
    },
    {
      id: 8, label: 'Table 08', zone: 'out', state: 'normal', seats: 4, covers: 4,
      seatedAt: nowMs - 52 * 60_000, lastServedAt: null, billAmount: 1440, vacant: false,
      items: [
        { id: 't8-1', qty: 1, name: 'Butter Chicken', modifiers: ['Less Spicy'] },
        { id: 't8-2', qty: 1, name: 'Dal Makhani', modifiers: [] },
        { id: 't8-3', qty: 3, name: 'Garlic Naan', modifiers: [] },
        { id: 't8-4', qty: 1, name: 'Veg Biryani', modifiers: [] },
        { id: 't8-5', qty: 1, name: 'Paneer Tikka', modifiers: ['No Onion'] },
        { id: 't8-6', qty: 2, name: 'Masala Chai', modifiers: [] },
        { id: 't8-7', qty: 1, name: 'Mango Lassi', modifiers: [] },
        { id: 't8-8', qty: 1, name: 'Filter Coffee', modifiers: [] },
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
        { id: 't10-1', qty: 2, name: 'Masala Dosa', modifiers: [] },
        { id: 't10-2', qty: 2, name: 'Filter Coffee', modifiers: [] },
      ],
    },
    {
      id: 11, label: 'Table 11', zone: 'terrace', state: 'collect', seats: 4, covers: 3,
      seatedAt: nowMs - 11 * 60_000, lastServedAt: null, billAmount: null, vacant: false,
      items: [
        { id: 't11-1', qty: 1, name: 'Paneer Tikka', modifiers: ['Extra Spicy'] },
        { id: 't11-2', qty: 2, name: 'Butter Naan', modifiers: [] },
        { id: 't11-3', qty: 1, name: 'Veg Biryani', modifiers: ['Jain'] },
      ],
    },
    {
      id: 12, label: 'Table 12', zone: 'terrace', state: 'normal', seats: 6, covers: 0,
      seatedAt: null, lastServedAt: todayAtTime(nowMs, 12, 20), billAmount: null, vacant: true, items: [],
    },
  ];
}
