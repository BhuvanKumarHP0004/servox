import type { Transition, Variants } from 'framer-motion';

export const SPRING_SETTLE: Transition = { type: 'spring', stiffness: 260, damping: 24 };
export const SPRING_BUTTON: Transition = { type: 'spring', stiffness: 420, damping: 26 };

type HeartbeatState = 'collect' | 'bill' | 'ordering';

const STATE_PULSE_CONFIG: Record<
  HeartbeatState,
  { duration: number; rgb: string; peakAlpha: number; midAlpha: number; solidHex: string; scales: number[]; blurPx: number; spreadPx: number }
> = {
  collect: { duration: 2.2, rgb: '59, 82, 162', peakAlpha: 0.45, midAlpha: 0.32, solidHex: '#3B52A2', scales: [1, 1.02, 1, 1.012, 1], blurPx: 20, spreadPx: 6 },
  bill: { duration: 1.5, rgb: '42, 123, 79', peakAlpha: 0.68, midAlpha: 0.48, solidHex: '#2A7B4F', scales: [1, 1.022, 1, 1.014, 1], blurPx: 24, spreadPx: 8 },
  ordering: { duration: 3.2, rgb: '245, 166, 35', peakAlpha: 0.34, midAlpha: 0.22, solidHex: '#F5A623', scales: [1, 1.008, 1, 1.004, 1], blurPx: 14, spreadPx: 3 },
};

export function createHeartbeatVariants(state: HeartbeatState, reducedMotion: boolean): Variants {
  const cfg = STATE_PULSE_CONFIG[state];
  if (reducedMotion) {
    return {
      pulse: {
        opacity: [0.85, 1, 0.85],
        boxShadow: `0 0 0 2.5px ${cfg.solidHex}`,
        transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
      },
    };
  }
  return {
    pulse: {
      scale: cfg.scales,
      boxShadow: [
        `0 0 0 0 rgba(${cfg.rgb}, 0)`,
        `0 0 ${cfg.blurPx}px ${cfg.spreadPx}px rgba(${cfg.rgb}, ${cfg.peakAlpha})`,
        `0 0 4px 1px rgba(${cfg.rgb}, 0.14)`,
        `0 0 ${Math.round(cfg.blurPx * 0.72)}px ${Math.max(2, cfg.spreadPx - 2)}px rgba(${cfg.rgb}, ${cfg.midAlpha})`,
        `0 0 0 0 rgba(${cfg.rgb}, 0)`,
      ],
      transition: { duration: cfg.duration, times: [0, 0.15, 0.3, 0.45, 1], ease: 'easeInOut', repeat: Infinity },
    },
  };
}
