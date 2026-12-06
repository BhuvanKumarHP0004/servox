import type { Transition, Variants } from 'framer-motion';

export const SPRING_SETTLE: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 24,
};

export const SPRING_BUTTON: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 26,
};

/**
 * Shared organic "lub-dub" breathing glow for STATE 2 (Final Bill Generated).
 * Rendered on an absolutely positioned layer behind the box so layout never shifts.
 */
export function createFinalBillHeartbeatVariants(
  reducedMotion: boolean
): Variants {
  if (reducedMotion) {
    return {
      pulse: {
        opacity: [0.85, 1, 0.85],
        boxShadow: '0 0 0 2.5px #2A7B4F',
        transition: {
          duration: 4,
          repeat: Infinity,
          ease: 'easeInOut',
        },
      },
    };
  }

  return {
    pulse: {
      scale: [1, 1.02, 1, 1.012, 1],
      boxShadow: [
        '0 0 0 0 rgba(42, 123, 79, 0)',
        '0 0 18px 4px rgba(42, 123, 79, 0.44)',
        '0 0 4px 1px rgba(42, 123, 79, 0.14)',
        '0 0 13px 2px rgba(42, 123, 79, 0.3)',
        '0 0 0 0 rgba(42, 123, 79, 0)',
      ],
      transition: {
        duration: 2.4,
        times: [0, 0.15, 0.3, 0.45, 1],
        ease: 'easeInOut',
        repeat: Infinity,
      },
    },
  };
}
