import { describe, expect, it } from 'vitest';
import { INITIAL_MENU, MenuItem } from '../data/menu';
import {
  calculateCartPricing,
  CHEESE_GARLIC_UPGRADE_PRICE,
  DAVARA_UPGRADE_PRICE,
  getCompleteYourBites,
  getLineUpgradeNudge,
  SHARING_PLATTER_DISCOUNT,
  UNLOCK_THRESHOLD,
} from './pricing';

describe('Servox Pricing & Upsell Engines', () => {
  it('stays locked below ₹280 and excludes claimed reward from qualifying subtotal', () => {
    // 265 is below 280; claiming cappuccino (85 special / 120 full) must NOT self-unlock
    const summary = calculateCartPricing(
      [
        { itemId: 'tandoori-paneer-pizza', qty: 1, upgrades: {} },
        { itemId: 'cappuccino', qty: 1, upgrades: {}, claimedUnlock: true },
      ],
      INITIAL_MENU
    );
    expect(summary.qualifyingSubtotal).toBe(265);
    expect(summary.isUnlocked).toBe(false);
    expect(summary.amountToUnlock).toBe(UNLOCK_THRESHOLD - 265);
    expect(summary.hasClaimedReward).toBe(false);
    expect(summary.unlockedSavings).toBe(0);
    // Cappuccino billed at full ₹120
    expect(summary.subtotal).toBe(265 + 120);
  });

  it('unlocks at >= ₹280 and applies special price to at most one reward unit', () => {
    const summary = calculateCartPricing(
      [
        { itemId: 'tandoori-paneer-pizza', qty: 1, upgrades: {} }, // 265
        { itemId: 'filter-coffee', qty: 1, upgrades: {} }, // 40 -> qualifying 305
        { itemId: 'cappuccino', qty: 1, upgrades: {}, claimedUnlock: true }, // special 85 vs 120
        { itemId: 'cold-coffee', qty: 1, upgrades: {}, claimedUnlock: true }, // should not double-claim
      ],
      INITIAL_MENU
    );
    expect(summary.qualifyingSubtotal).toBe(305 + 110);
    expect(summary.isUnlocked).toBe(true);
    expect(summary.hasClaimedReward).toBe(true);
    expect(summary.claimedRewardId).toBe('cappuccino');
    expect(summary.unlockedSavings).toBe(35);
    expect(summary.subtotal).toBe(265 + 40 + 85 + 110);
    expect(summary.gst).toBe(Math.round(summary.subtotal * 0.05 * 100) / 100);
    expect(summary.grandTotal).toBe(Math.round((summary.subtotal + summary.gst) * 100) / 100);
  });

  it('calculates craft upgrades (Davara +₹65, Cheese Garlic +₹35, Sharing -₹90 for 4+ items)', () => {
    const cart3 = [
      { itemId: 'filter-coffee', qty: 1, upgrades: { davara: true } }, // 40 + 65 = 105
      { itemId: 'irani-bun-maska', qty: 1, upgrades: { cheeseGarlic: true } }, // 75 + 35 = 110
      { itemId: 'masala-dosa', qty: 1, upgrades: { sharing: true } }, // 110 (<4 items so no discount)
    ];
    const summary3 = calculateCartPricing(cart3, INITIAL_MENU);
    expect(summary3.sharingPlatterApplied).toBe(false);
    expect(summary3.sharingPlatterDiscount).toBe(0);
    expect(summary3.subtotal).toBe(105 + 110 + 110);

    const cart4 = [
      ...cart3,
      { itemId: 'tandoori-paneer-pizza', qty: 1, upgrades: { sharing: true } }, // 265 -> 4 items total
    ];
    const summary4 = calculateCartPricing(cart4, INITIAL_MENU);
    expect(summary4.totalItemsCount).toBe(4);
    expect(summary4.sharingPlatterApplied).toBe(true);
    expect(summary4.sharingPlatterDiscount).toBe(SHARING_PLATTER_DISCOUNT);
    expect(summary4.subtotal).toBe(105 + 110 + 110 + 265 - SHARING_PLATTER_DISCOUNT);

    expect(getLineUpgradeNudge(cart4[0], 4)?.deltaPrice).toBe(DAVARA_UPGRADE_PRICE);
    expect(getLineUpgradeNudge(cart4[1], 4)?.deltaPrice).toBe(CHEESE_GARLIC_UPGRADE_PRICE);
    expect(getLineUpgradeNudge(cart4[3], 4)?.type).toBe('sharing');
  });

  it('filters Complete Your Bites to available ₹35-₹99 addOns not in cart', () => {
    const bitesInitial = getCompleteYourBites(INITIAL_MENU, []);
    const ids = bitesInitial.map((b) => b.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'filter-coffee',
        'masala-chai',
        'medu-vada',
        'irani-bun-maska',
      ])
    );

    const afterAdd = getCompleteYourBites(
      INITIAL_MENU,
      [{ itemId: 'masala-chai', qty: 1, upgrades: {} }]
    );
    expect(afterAdd.some((b) => b.id === 'masala-chai')).toBe(false);

    const soldOutMenu: MenuItem[] = INITIAL_MENU.map((m) =>
      m.id === 'irani-bun-maska' ? { ...m, status: 'soldout', stock: 0 } : m
    );
    const afterSoldOut = getCompleteYourBites(soldOutMenu, []);
    expect(afterSoldOut.some((b) => b.id === 'irani-bun-maska')).toBe(false);
  });
});
