import { useReducedMotion as useFramerReducedMotion } from 'framer-motion';

export function useReducedMotionPreference(): boolean {
  return Boolean(useFramerReducedMotion());
}
