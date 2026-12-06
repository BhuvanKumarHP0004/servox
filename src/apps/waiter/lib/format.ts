const inrFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export function formatINR(amount: number): string {
  return `₹${inrFormatter.format(amount)}`;
}

export function formatINRSpoken(amount: number): string {
  return `${inrFormatter.format(amount)} rupees`;
}

export function formatTableNumber(id: number): string {
  return String(id).padStart(2, '0');
}

export function formatClockHHMM(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatTime12h(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

export function getElapsedMinutes(seatedAt: number, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - seatedAt) / 60_000));
}

export function formatWaitMinutes(minutes: number): string {
  return `${String(minutes).padStart(2, '0')}m`;
}
