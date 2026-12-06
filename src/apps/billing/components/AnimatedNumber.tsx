import { animate } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotionPreference } from '../hooks/useReducedMotion';

interface AnimatedNumberProps {
  value: number;
  format: (value: number) => string;
  durationSec?: number;
  className?: string;
}

/**
 * Smoothly counts up/down between numeric values without layout shift.
 */
export function AnimatedNumber({
  value,
  format,
  durationSec = 0.6,
  className = '',
}: AnimatedNumberProps) {
  const reducedMotion = useReducedMotionPreference();
  const [displayValue, setDisplayValue] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    if (reducedMotion || currentRef.current === value) {
      currentRef.current = value;
      setDisplayValue(value);
      return;
    }

    const from = currentRef.current;
    const controls = animate(from, value, {
      duration: durationSec,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        const rounded = Math.round(latest);
        currentRef.current = rounded;
        setDisplayValue(rounded);
      },
      onComplete: () => {
        currentRef.current = value;
        setDisplayValue(value);
      },
    });

    return () => controls.stop();
  }, [value, durationSec, reducedMotion]);

  return <span className={className}>{format(displayValue)}</span>;
}
