/**
 * Format INR currency without decimals unless fractional paise exist.
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  if (Number.isInteger(rounded)) {
    return `₹${rounded}`;
  }
  return `₹${rounded.toFixed(2).replace(/\.?0+$/, '')}`;
}
