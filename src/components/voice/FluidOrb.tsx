import { motion } from 'framer-motion';
import { useEffect, useId, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { VoiceState } from '../../store/useStore';

interface FluidOrbProps {
  voiceState: VoiceState;
  amplitude: number;
  size?: number;
  compact?: boolean;
  onClick?: () => void;
  layoutId?: string;
}

const NUM_POINTS = 12;

function buildCatmullRomClosedPath(points: Array<{ x: number; y: number }>): string {
  const n = points.length;
  if (n < 3) return '';
  let d = `M ${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
  }
  return d + ' Z';
}

function generateBlobPath(
  cx: number,
  cy: number,
  baseR: number,
  t: number,
  phaseOffset: number,
  ampScale: number,
  swirlSpeed: number
): string {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < NUM_POINTS; i++) {
    const angle = (i / NUM_POINTS) * Math.PI * 2 + t * swirlSpeed;
    const wave1 = Math.sin(angle * 2 + t * 1.4 + phaseOffset);
    const wave2 = Math.cos(angle * 3 - t * 1.9 + phaseOffset * 1.7);
    const wave3 = Math.sin(angle * 5 + t * 2.6 - phaseOffset);
    const displacement = (wave1 * 0.5 + wave2 * 0.32 + wave3 * 0.18) * ampScale;
    const r = baseR + displacement;
    pts.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    });
  }
  return buildCatmullRomClosedPath(pts);
}

const STATE_LABELS: Record<VoiceState, string> = {
  idle: 'Servox voice companion — idle, ready to listen',
  listening: 'Servox voice companion — listening to your table',
  thinking: 'Servox voice companion — thinking about your order',
  speaking: 'Servox voice companion — speaking',
};

export function FluidOrb({
  voiceState,
  amplitude,
  size = 168,
  compact = false,
  onClick,
  layoutId = 'voice-orb',
}: FluidOrbProps) {
  const reduced = useReducedMotion();
  const patternId = useId();
  const outerPathRef = useRef<SVGPathElement | null>(null);
  const midPathRef = useRef<SVGPathElement | null>(null);
  const innerPathRef = useRef<SVGPathElement | null>(null);
  const brassRingRef = useRef<SVGPathElement | null>(null);

  const stateRef = useRef({ voiceState, amplitude, reduced });
  stateRef.current = { voiceState, amplitude, reduced };

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const { voiceState: st, amplitude: amp, reduced: red } = stateRef.current;

      const cx = 100;
      const cy = 100;

      if (red) {
        // Static organic silhouette in reduced motion mode
        const staticD = generateBlobPath(cx, cy, 62, 0.4, 0, 2.5, 0);
        const staticInner = generateBlobPath(cx, cy, 50, 0.4, 1.2, 2.0, 0);
        outerPathRef.current?.setAttribute('d', staticD);
        midPathRef.current?.setAttribute('d', staticD);
        innerPathRef.current?.setAttribute('d', staticInner);
        brassRingRef.current?.setAttribute('d', generateBlobPath(cx, cy, 68, 0.4, 0.5, 1.8, 0));
        return;
      }

      const breath = 1 + Math.sin(elapsed * ((Math.PI * 2) / 5)) * 0.035; // ~5s slow breathing
      let baseR = 60 * breath;
      let wobble = 3.2;
      let speed = 0.8;
      let swirl = 0.08;

      if (st === 'listening') {
        baseR = 60 + amp * 10;
        wobble = 4.2 + amp * 9.5;
        speed = 2.0;
        swirl = 0.16;
      } else if (st === 'thinking') {
        baseR = 54 + Math.sin(elapsed * 3) * 2.5;
        wobble = 4.6;
        speed = 2.8;
        swirl = 0.55;
      } else if (st === 'speaking') {
        baseR = 60 + amp * 7;
        wobble = 4.0 + amp * 7.5;
        speed = 2.3;
        swirl = 0.22;
      }

      const t = elapsed * speed;
      const outerD = generateBlobPath(cx, cy, baseR, t, 0, wobble, swirl);
      const midD = generateBlobPath(cx, cy, baseR * 0.92, t * 1.12, 1.9, wobble * 0.85, -swirl * 0.6);
      const innerD = generateBlobPath(cx, cy, baseR * 0.78, t * 0.95, 3.6, wobble * 0.7, swirl * 0.4);
      const ringD = generateBlobPath(cx, cy, baseR + 6.5, t * 0.7, 0.9, wobble * 0.45, swirl * 0.5);

      outerPathRef.current?.setAttribute('d', outerD);
      midPathRef.current?.setAttribute('d', midD);
      innerPathRef.current?.setAttribute('d', innerD);
      brassRingRef.current?.setAttribute('d', ringD);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const isActive = voiceState === 'listening' || voiceState === 'speaking';

  return (
    <motion.div
      layoutId={layoutId}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      style={{ width: size, height: size }}
      className="relative flex items-center justify-center select-none"
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={STATE_LABELS[voiceState]}
        className="group relative flex h-full w-full cursor-pointer items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
      >
        <svg
          role="img"
          aria-label={STATE_LABELS[voiceState]}
          viewBox="0 0 200 200"
          className="h-full w-full overflow-visible"
        >
          <defs>
            {/* Subtle paper-ink stipple texture inside terracotta fill */}
            <pattern
              id={patternId}
              width="12"
              height="12"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2.5" cy="3" r="0.65" fill="#231712" fillOpacity="0.16" />
              <circle cx="8.5" cy="5.5" r="0.5" fill="#FFFDF9" fillOpacity="0.14" />
              <circle cx="5.5" cy="9.5" r="0.6" fill="#231712" fillOpacity="0.12" />
              <circle cx="10.5" cy="10.5" r="0.45" fill="#231712" fillOpacity="0.14" />
            </pattern>
          </defs>

          {/* Expanding concentric hand-drawn ripple rings when listening / speaking */}
          {!reduced && !compact && isActive && (
            <>
              <motion.circle
                cx="100"
                cy="100"
                r="74"
                fill="none"
                stroke={voiceState === 'listening' ? '#F5A623' : '#B8893B'}
                strokeWidth="1.25"
                strokeDasharray="6 4"
                initial={{ r: 68, opacity: 0.7 }}
                animate={{ r: 94, opacity: 0 }}
                transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
              />
              <motion.circle
                cx="100"
                cy="100"
                r="74"
                fill="none"
                stroke="#B8893B"
                strokeWidth="1"
                strokeDasharray="3 5"
                initial={{ r: 68, opacity: 0.55 }}
                animate={{ r: 92, opacity: 0 }}
                transition={{ duration: 1.9, delay: 0.9, repeat: Infinity, ease: 'easeOut' }}
              />
            </>
          )}

          {/* Outer brass hairline ring */}
          <path
            ref={brassRingRef}
            fill="none"
            stroke={voiceState === 'listening' ? '#F5A623' : '#B8893B'}
            strokeWidth={compact ? 2.2 : 1.4}
            strokeOpacity={0.85}
          />

          {/* Layer 1: Warm deep terracotta shadow blob */}
          <path
            ref={outerPathRef}
            fill="#A94724"
            fillOpacity={0.88}
          />

          {/* Layer 2: Primary matte terracotta clay blob */}
          <path
            ref={midPathRef}
            fill="#C85A32"
          />

          {/* Layer 3: Paper-ink stippled core + turmeric inner ring when listening */}
          <path
            ref={innerPathRef}
            fill={`url(#${patternId})`}
            stroke={voiceState === 'listening' ? '#F5A623' : '#FFFDF9'}
            strokeWidth={voiceState === 'listening' ? 2 : 0.9}
            strokeOpacity={voiceState === 'listening' ? 0.95 : 0.25}
          />

          {/* Subtle center mark in thinking state */}
          {voiceState === 'thinking' && (
            <motion.circle
              cx="100"
              cy="100"
              r="18"
              fill="none"
              stroke="#FFFDF9"
              strokeWidth="1.5"
              strokeDasharray="8 6"
              strokeOpacity="0.8"
              animate={reduced ? undefined : { rotate: 360 }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '100px 100px' }}
            />
          )}
        </svg>
      </button>
    </motion.div>
  );
}
