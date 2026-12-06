import { motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export interface CoffeeBranchProps {
  variant: 'a' | 'b' | 'c';
  className?: string;
}

const BRANCH_CONFIGS = {
  a: {
    viewBox: '0 0 180 260',
    stem: 'M18,248 C34,205 56,170 72,126 C88,82 114,48 156,18',
    twigs: [
      'M62,152 C42,138 28,128 16,112',
      'M84,96 C106,86 128,84 146,74',
      'M108,58 C94,40 84,26 76,12',
    ],
    leaves: [
      'M16,112 C6,98 18,76 38,84 C44,98 34,114 16,112 Z',
      'M68,144 C56,122 72,102 90,114 C92,130 82,142 68,144 Z',
      'M146,74 C162,62 174,76 164,92 C152,96 142,88 146,74 Z',
      'M76,12 C64,22 72,40 88,38 C94,28 88,16 76,12 Z',
      'M156,18 C144,6 162,-2 172,10 C174,20 166,24 156,18 Z',
    ],
    cherries: [
      { cx: 54, cy: 146, r: 4.5 },
      { cx: 62, cy: 158, r: 4 },
      { cx: 96, cy: 88, r: 4.5 },
      { cx: 106, cy: 96, r: 3.8 },
    ],
  },
  b: {
    viewBox: '0 0 190 240',
    stem: 'M168,224 C142,186 124,154 96,118 C68,82 44,54 14,22',
    twigs: [
      'M118,148 C138,136 154,122 172,106',
      'M86,104 C64,108 42,114 24,104',
      'M56,64 C68,42 78,28 88,14',
    ],
    leaves: [
      'M172,106 C182,88 164,74 148,86 C146,100 158,110 172,106 Z',
      'M24,104 C8,96 6,118 22,124 C34,122 36,110 24,104 Z',
      'M88,14 C102,12 108,30 92,38 C82,36 80,22 88,14 Z',
      'M14,22 C6,10 22,2 32,14 C34,24 24,28 14,22 Z',
    ],
    cherries: [
      { cx: 126, cy: 140, r: 4.5 },
      { cx: 118, cy: 154, r: 4 },
      { cx: 78, cy: 96, r: 4.2 },
    ],
  },
  c: {
    viewBox: '0 0 220 140',
    stem: 'M12,118 C54,96 96,86 142,64 C168,52 190,34 208,16',
    twigs: [
      'M66,92 C60,68 54,48 44,32',
      'M128,70 C142,88 158,100 178,108',
    ],
    leaves: [
      'M44,32 C28,22 22,42 38,52 C48,50 52,40 44,32 Z',
      'M178,108 C194,116 202,98 186,88 C176,88 172,98 178,108 Z',
      'M208,16 C214,4 196,-2 190,12 C192,22 202,24 208,16 Z',
      'M98,84 C94,64 114,56 122,72 C118,84 108,88 98,84 Z',
    ],
    cherries: [
      { cx: 74, cy: 84, r: 4.2 },
      { cx: 136, cy: 62, r: 4.5 },
      { cx: 146, cy: 70, r: 3.8 },
    ],
  },
} as const;

const DASH_LEN = 320;

export function CoffeeBranch({ variant, className = '' }: CoffeeBranchProps) {
  const reduced = useReducedMotion();
  const cfg = BRANCH_CONFIGS[variant];

  return (
    <svg
      aria-hidden="true"
      viewBox={cfg.viewBox}
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      <motion.path
        d={cfg.stem}
        stroke="#B8893B"
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={0.5}
        strokeDasharray={DASH_LEN}
        initial={reduced ? false : { strokeDashoffset: DASH_LEN, opacity: 0 }}
        animate={{ strokeDashoffset: 0, opacity: 1 }}
        transition={reduced ? { duration: 0.2 } : { duration: 1.1, ease: 'easeOut' }}
      />
      {cfg.twigs.map((d, idx) => (
        <motion.path
          key={`twig-${idx}`}
          d={d}
          stroke="#B8893B"
          strokeWidth={1.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.46}
          strokeDasharray={DASH_LEN}
          initial={reduced ? false : { strokeDashoffset: DASH_LEN, opacity: 0 }}
          animate={{ strokeDashoffset: 0, opacity: 1 }}
          transition={
            reduced
              ? { duration: 0.2 }
              : { duration: 0.85, delay: 0.2 + idx * 0.12, ease: 'easeOut' }
          }
        />
      ))}
      {cfg.leaves.map((d, idx) => (
        <motion.path
          key={`leaf-${idx}`}
          d={d}
          stroke="#4A6B53"
          strokeWidth={1.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.52}
          fill="#4A6B53"
          fillOpacity={0.07}
          strokeDasharray={DASH_LEN}
          initial={reduced ? false : { strokeDashoffset: DASH_LEN, opacity: 0 }}
          animate={{ strokeDashoffset: 0, opacity: 1 }}
          transition={
            reduced
              ? { duration: 0.2 }
              : { duration: 0.75, delay: 0.35 + idx * 0.08, ease: 'easeOut' }
          }
        />
      ))}
      {cfg.cherries.map((c, idx) => (
        <motion.circle
          key={`cherry-${idx}`}
          cx={c.cx}
          cy={c.cy}
          r={c.r}
          stroke="#B8893B"
          strokeWidth={1.25}
          strokeOpacity={0.56}
          fill="#C85A32"
          fillOpacity={0.2}
          initial={reduced ? false : { scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={
            reduced
              ? { duration: 0.2 }
              : { duration: 0.4, delay: 0.65 + idx * 0.06, ease: 'easeOut' }
          }
        />
      ))}
    </svg>
  );
}
