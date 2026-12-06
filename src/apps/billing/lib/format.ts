const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats whole rupee amounts with Indian digit grouping (e.g., ₹1,440, ₹18,450, ₹1,12,300).
 */
export function formatINR(rupees: number): string {
  const abs = Math.abs(Math.round(rupees));
  const formatted = `₹${inrWholeFormatter.format(abs)}`;
  return rupees < 0 ? `-${formatted}` : formatted;
}

/**
 * Formats an integer paise value into ₹ using Indian digit grouping.
 * Shows 2 decimals by default or drops .00 if exactWhole is false.
 */
export function formatINRFromPaise(
  paise: number,
  options: { forceDecimals?: boolean } = {}
): string {
  const absPaise = Math.abs(Math.round(paise));
  const rupees = absPaise / 100;
  const shouldShowDecimals = options.forceDecimals ?? absPaise % 100 !== 0;
  const formatted = shouldShowDecimals
    ? `₹${inrDecimalFormatter.format(rupees)}`
    : `₹${inrWholeFormatter.format(rupees)}`;
  return paise < 0 ? `-${formatted}` : formatted;
}

export function formatSignedRoundOff(roundOffPaise: number): string {
  if (roundOffPaise === 0) return '₹0.00';
  const sign = roundOffPaise > 0 ? '+' : '-';
  const absRupees = Math.abs(roundOffPaise) / 100;
  return `${sign}₹${inrDecimalFormatter.format(absRupees)}`;
}

export function formatTableNumber(id: number): string {
  return String(id).padStart(2, '0');
}

export function formatClockHHMM(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatTime12h(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatReceiptDate(epochMs: number): string {
  return new Date(epochMs).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getElapsedMinutes(seatedAt: number, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - seatedAt) / 60_000));
}

export function formatElapsedMinutes(minutes: number): string {
  return `${minutes}m`;
}
