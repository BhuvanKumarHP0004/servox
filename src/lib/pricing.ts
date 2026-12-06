import { CartLine, MenuItem } from '../data/menu';

export const UNLOCK_THRESHOLD = 280;
export const GST_RATE = 0.05;
export const DAVARA_UPGRADE_PRICE = 65;
export const CHEESE_GARLIC_UPGRADE_PRICE = 35;
export const SHARING_PLATTER_DISCOUNT = 90;
export const SHARING_PLATTER_MIN_ITEMS = 4;

export type UpgradeType = 'davara' | 'cheeseGarlic' | 'sharing';

export interface UpgradeNudge {
  type: UpgradeType;
  label: string;
  appliedLabel: string;
  deltaPrice: number; // +65, +35, or -90
  applied: boolean;
}

export interface PricedCartLine {
  line: CartLine;
  item: MenuItem;
  baseUnitPrice: number;
  effectiveUnitPrice: number;
  upgradeDeltaTotal: number;
  lineTotal: number;
  isClaimedUnlock: boolean;
  unlockSavings: number;
  upgradeLabels: string[];
}

export interface CartPricingSummary {
  lines: PricedCartLine[];
  totalItemsCount: number;
  qualifyingSubtotal: number;
  isUnlocked: boolean;
  amountToUnlock: number;
  unlockProgressPct: number;
  hasClaimedReward: boolean;
  claimedRewardId: string | null;
  sharingPlatterApplied: boolean;
  sharingPlatterDiscount: number;
  unlockedSavings: number;
  totalSavings: number;
  subtotal: number;
  gst: number;
  grandTotal: number;
}

export function getLineUpgradeDeltaPerUnit(upgrades: CartLine['upgrades']): number {
  let delta = 0;
  if (upgrades.davara) delta += DAVARA_UPGRADE_PRICE;
  if (upgrades.cheeseGarlic) delta += CHEESE_GARLIC_UPGRADE_PRICE;
  return delta;
}

export function calculateCartPricing(
  cart: readonly CartLine[],
  menu: readonly MenuItem[]
): CartPricingSummary {
  const menuById = new Map<string, MenuItem>();
  for (const item of menu) {
    menuById.set(item.id, item);
  }

  // First pass: compute qualifying subtotal excluding claimed unlock reward lines
  // so a threshold reward cannot unlock itself.
  let qualifyingSubtotal = 0;
  let totalItemsCount = 0;
  let claimedRewardId: string | null = null;

  for (const line of cart) {
    if (line.qty <= 0) continue;
    const item = menuById.get(line.itemId);
    if (!item) continue;

    totalItemsCount += line.qty;

    if (line.claimedUnlock && item.unlock && !claimedRewardId) {
      claimedRewardId = item.id;
      // Claimed reward's extra units beyond 1 (if any) count normally, but 1st unit is the reward
      const extraQty = Math.max(0, line.qty - 1);
      const unitUpgradeDelta = getLineUpgradeDeltaPerUnit(line.upgrades);
      qualifyingSubtotal += extraQty * (item.price + unitUpgradeDelta);
    } else {
      const unitUpgradeDelta = getLineUpgradeDeltaPerUnit(line.upgrades);
      qualifyingSubtotal += line.qty * (item.price + unitUpgradeDelta);
    }
  }

  const isUnlocked = qualifyingSubtotal >= UNLOCK_THRESHOLD;
  const amountToUnlock = Math.max(0, UNLOCK_THRESHOLD - qualifyingSubtotal);
  const unlockProgressPct = Math.min(100, Math.round((qualifyingSubtotal / UNLOCK_THRESHOLD) * 100));

  let rawSubtotal = 0;
  let unlockedSavings = 0;
  let hasSharingFlag = false;
  let activeClaimedId: string | null = null;

  const lines: PricedCartLine[] = [];

  for (const line of cart) {
    if (line.qty <= 0) continue;
    const item = menuById.get(line.itemId);
    if (!item) continue;

    if (line.upgrades.sharing) {
      hasSharingFlag = true;
    }

    const unitUpgradeDelta = getLineUpgradeDeltaPerUnit(line.upgrades);
    const upgradeDeltaTotal = unitUpgradeDelta * line.qty;

    // Only 1 unit of 1 reward item can receive the unlocked special price,
    // and only when subtotal qualifies.
    const canApplyReward =
      Boolean(line.claimedUnlock) &&
      Boolean(item.unlock) &&
      isUnlocked &&
      activeClaimedId === null;

    let lineTotal = 0;
    let lineUnlockSavings = 0;

    if (canApplyReward && item.unlock) {
      activeClaimedId = item.id;
      const extraQty = Math.max(0, line.qty - 1);
      lineTotal = item.unlock.special + extraQty * item.price + upgradeDeltaTotal;
      lineUnlockSavings = item.unlock.anchor - item.unlock.special;
      unlockedSavings += lineUnlockSavings;
    } else {
      lineTotal = line.qty * item.price + upgradeDeltaTotal;
    }

    rawSubtotal += lineTotal;

    const upgradeLabels: string[] = [];
    if (line.upgrades.davara) {
      upgradeLabels.push(`Brass Davara Set + Bun Maska (+₹${DAVARA_UPGRADE_PRICE})`);
    }
    if (line.upgrades.cheeseGarlic) {
      upgradeLabels.push(`Cheese Garlic (+₹${CHEESE_GARLIC_UPGRADE_PRICE})`);
    }

    lines.push({
      line,
      item,
      baseUnitPrice: item.price,
      effectiveUnitPrice: canApplyReward && item.unlock ? item.unlock.special : item.price,
      upgradeDeltaTotal,
      lineTotal,
      isClaimedUnlock: canApplyReward,
      unlockSavings: lineUnlockSavings,
      upgradeLabels,
    });
  }

  const sharingPlatterApplied =
    hasSharingFlag && totalItemsCount >= SHARING_PLATTER_MIN_ITEMS;
  const sharingPlatterDiscount = sharingPlatterApplied ? SHARING_PLATTER_DISCOUNT : 0;

  const subtotal = Math.max(0, rawSubtotal - sharingPlatterDiscount);
  const gst = Math.round(subtotal * GST_RATE * 100) / 100;
  const grandTotal = Math.round((subtotal + gst) * 100) / 100;
  const totalSavings = unlockedSavings + sharingPlatterDiscount;

  return {
    lines,
    totalItemsCount,
    qualifyingSubtotal,
    isUnlocked,
    amountToUnlock,
    unlockProgressPct,
    hasClaimedReward: activeClaimedId !== null,
    claimedRewardId: activeClaimedId,
    sharingPlatterApplied,
    sharingPlatterDiscount,
    unlockedSavings,
    totalSavings,
    subtotal,
    gst,
    grandTotal,
  };
}

/**
 * Engine 6: Tactile portion & craft upgrade nudge (one inline pill inside a Polaroid slip).
 */
export function getLineUpgradeNudge(
  line: CartLine,
  totalItemsCount: number
): UpgradeNudge | null {
  if (line.itemId === 'filter-coffee' || line.itemId === 'masala-chai') {
    return {
      type: 'davara',
      label: `Upgrade to Brass Davara Set + Bun Maska (+₹${DAVARA_UPGRADE_PRICE})?`,
      appliedLabel: '✓ Brass Davara Set',
      deltaPrice: DAVARA_UPGRADE_PRICE,
      applied: Boolean(line.upgrades.davara),
    };
  }

  if (
    line.itemId === 'irani-bun-maska' ||
    line.itemId === 'bombay-masala-sandwich'
  ) {
    return {
      type: 'cheeseGarlic',
      label: `Make it Cheese Garlic (+₹${CHEESE_GARLIC_UPGRADE_PRICE})?`,
      appliedLabel: '✓ Cheese Garlic',
      deltaPrice: CHEESE_GARLIC_UPGRADE_PRICE,
      applied: Boolean(line.upgrades.cheeseGarlic),
    };
  }

  if (totalItemsCount >= SHARING_PLATTER_MIN_ITEMS) {
    return {
      type: 'sharing',
      label: `Switch to Sharing Platter & save ₹${SHARING_PLATTER_DISCOUNT}?`,
      appliedLabel: `✓ Sharing Platter (−₹${SHARING_PLATTER_DISCOUNT})`,
      deltaPrice: -SHARING_PLATTER_DISCOUNT,
      applied: Boolean(line.upgrades.sharing),
    };
  }

  return null;
}

/**
 * Engine 1: Reward items eligible for Threshold-Unlocked Cross-Selling.
 */
export function getUnlockRewards(menu: readonly MenuItem[]): MenuItem[] {
  return menu.filter((m) => Boolean(m.unlock) && m.status !== 'soldout');
}

/**
 * Engine 3: Complete Your Bites carousel items (low-friction ₹39–₹99 add-ons not yet in cart).
 */
export function getCompleteYourBites(
  menu: readonly MenuItem[],
  cart: readonly CartLine[]
): MenuItem[] {
  const inCart = new Set(cart.filter((c) => c.qty > 0).map((c) => c.itemId));
  return menu.filter(
    (m) =>
      Boolean(m.addOn) &&
      m.status !== 'soldout' &&
      m.stock > 0 &&
      !inCart.has(m.id) &&
      m.price >= 35 &&
      m.price <= 99
  );
}
