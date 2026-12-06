import { useEffect, useRef, useState } from 'react';
import { VoiceState } from '../../data/demoScript';
import { useReducedMotionPreference } from '../../hooks/useReducedMotion';

interface FluidOrbProps {
  voiceState: VoiceState;
  audioLevel: number; // 0..1
  onTap: () => void;
}

interface Ripple {
  id: number;
  bornAt: number;
}

// Deterministic layered sine/value noise for smooth organic blob morphing
function organicNoise(angle: number, time: number, seed: number): number {
  return (
    Math.sin(angle * 3 + time * 1.4 + seed) * 0.45 +
    Math.cos(angle * 5 - time * 1.9 + seed * 1.7) * 0.35 +
    Math.sin(angle * 2 + time * 0.85 + seed * 0.6) * 0.2
  );
}

// Closed smooth Catmull-Rom to cubic Bezier SVG path
function buildClosedBlobPath(points: Array<{ x: number; y: number }>): string {
  const n = points.length;
  if (n < 3) return '';
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d + ' Z';
}

const POINT_COUNT = 16;
const CX = 150;
const CY = 150;

export function FluidOrb({ voiceState, audioLevel, onTap }: FluidOrbProps) {
  const reducedMotion = useReducedMotionPreference();
  const mainPathRef = useRef<SVGPathElement>(null);
  const glowPathRef = useRef<SVGPathElement>(null);
  const brassRingRef = useRef<SVGPathElement>(null);
  const spiceGroupRef = useRef<SVGGElement>(null);
  const ripplesGroupRef = useRef<SVGGElement>(null);

  const levelRef = useRef(audioLevel);
  levelRef.current = audioLevel;

  const stateRef = useRef(voiceState);
  stateRef.current = voiceState;

  const ripplesRef = useRef<Ripple[]>([]);
  const nextRippleIdRef = useRef(1);
  const lastRippleAtRef = useRef(0);

  const [fallbackScale, setFallbackScale] = useState(1);

  // Reduced-motion gentle static/opacity breathing fallback
  useEffect(() => {
    if (!reducedMotion) return;
    if (voiceState === 'listening') setFallbackScale(1.04);
    else if (voiceState === 'processing') setFallbackScale(0.95);
    else if (voiceState === 'speaking') setFallbackScale(1.03);
    else setFallbackScale(1);
  }, [reducedMotion, voiceState]);

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;
    const startTime = performance.now();

    const frame = (now: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      const elapsed = (now - startTime) / 1000;
      const mode = stateRef.current;
      const lvl = levelRef.current;

      // Determine cadence & morph amplitude per state
      let baseR = 84;
      let amp = 4.2;
      let speed = 1.0;

      if (mode === 'idle') {
        const breath = Math.sin((elapsed * Math.PI * 2) / 4.5);
        baseR = 83 + breath * 3.2; // 1 -> 1.04 breathing
        amp = 4.2 + breath * 1.1;
        speed = 0.72;
      } else if (mode === 'listening') {
        baseR = 86 + lvl * 12;
        amp = 7.5 + lvl * 13.5;
        speed = 2.1 + lvl * 1.4;

        // Spawn concentric ripples on level peaks
        if (lvl > 0.56 && now - lastRippleAtRef.current > 460) {
          lastRippleAtRef.current = now;
          ripplesRef.current.push({ id: nextRippleIdRef.current++, bornAt: now });
          if (ripplesRef.current.length > 3) ripplesRef.current.shift();
        }
      } else if (mode === 'processing') {
        baseR = 76 + Math.sin(elapsed * 4.2) * 2.5;
        amp = 6.2;
        speed = 2.6;
      } else if (mode === 'speaking') {
        const cadence = Math.sin(elapsed * 5.2) * 0.5 + Math.cos(elapsed * 3.1) * 0.5;
        baseR = 85 + cadence * 5.5;
        amp = 6.0 + Math.abs(cadence) * 5.5;
        speed = 1.65;
      }

      const mainPts: Array<{ x: number; y: number }> = [];
      const brassPts: Array<{ x: number; y: number }> = [];

      for (let i = 0; i < POINT_COUNT; i++) {
        const angle = (i / POINT_COUNT) * Math.PI * 2;
        const n1 = organicNoise(angle, elapsed * speed, 0.4);
        const r = baseR + n1 * amp;
        mainPts.push({
          x: CX + Math.cos(angle) * r,
          y: CY + Math.sin(angle) * r,
        });

        // Lagged echoing brass ring
        const n2 = organicNoise(angle, (elapsed - 0.24) * speed, 0.4);
        const rBrass = baseR + 11 + n2 * (amp * 0.78);
        brassPts.push({
          x: CX + Math.cos(angle) * rBrass,
          y: CY + Math.sin(angle) * rBrass,
        });
      }

      const mainD = buildClosedBlobPath(mainPts);
      const brassD = buildClosedBlobPath(brassPts);

      mainPathRef.current?.setAttribute('d', mainD);
      glowPathRef.current?.setAttribute('d', mainD);
      brassRingRef.current?.setAttribute('d', brassD);

      // Orbiting turmeric spice particles during processing
      if (spiceGroupRef.current) {
        const visible = mode === 'processing';
        spiceGroupRef.current.setAttribute('opacity', visible ? '0.95' : '0');
        if (visible) {
          const children = spiceGroupRef.current.children;
          for (let i = 0; i < children.length; i++) {
            const a = elapsed * (2.4 + (i % 3) * 0.5) + (i * Math.PI * 2) / children.length;
            const orbitR = 96 + Math.sin(elapsed * 3 + i) * 7;
            children[i].setAttribute('cx', (CX + Math.cos(a) * orbitR).toFixed(1));
            children[i].setAttribute('cy', (CY + Math.sin(a) * orbitR).toFixed(1));
          }
        }
      }

      // Animate expanding fading concentric ripples
      if (ripplesGroupRef.current) {
        ripplesRef.current = ripplesRef.current.filter((rp) => now - rp.bornAt < 1450);
        const nodes = ripplesGroupRef.current.children;
        for (let i = 0; i < nodes.length; i++) {
          const rp = ripplesRef.current[i];
          const el = nodes[i] as SVGCircleElement;
          if (!rp) {
            el.setAttribute('opacity', '0');
          } else {
            const p = (now - rp.bornAt) / 1450;
            const radius = 88 + p * 54;
            const opacity = (1 - p) * 0.55;
            el.setAttribute('r', radius.toFixed(1));
            el.setAttribute('opacity', opacity.toFixed(3));
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  return (
    <button
      type="button"
      onClick={onTap}
      aria-label="Tap to speak"
      className="relative flex items-center justify-center w-[min(53vw,224px)] h-[min(53vw,224px)] rounded-full focus-visible:outline-diner-saffron cursor-pointer select-none group"
    >
      <svg
        viewBox="0 0 300 300"
        className="w-full h-full overflow-visible transition-transform duration-300"
        style={reducedMotion ? { transform: `scale(${fallbackScale})` } : undefined}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="servoxOrbGrad" cx="38%" cy="34%" r="66%">
            <stop offset="0%" stopColor="#F5A623" />
            <stop offset="56%" stopColor="#E85D24" />
            <stop offset="100%" stopColor="#C23B1E" />
          </radialGradient>

          <radialGradient id="servoxGlossGrad" cx="35%" cy="28%" r="55%">
            <stop offset="0%" stopColor="#FFFDF9" stopOpacity="0.62" />
            <stop offset="65%" stopColor="#FFFDF9" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FFFDF9" stopOpacity="0" />
          </radialGradient>

          <filter id="orbTurmericGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        {/* Concentric listening ripples */}
        <g ref={ripplesGroupRef}>
          {[0, 1, 2].map((idx) => (
            <circle
              key={idx}
              cx={CX}
              cy={CY}
              r={90}
              fill="none"
              stroke={idx % 2 === 0 ? '#F5A623' : '#E85D24'}
              strokeWidth="2"
              opacity="0"
            />
          ))}
        </g>

        {/* Soft turmeric outer aura */}
        <path
          ref={glowPathRef}
          d="M 234 150 A 84 84 0 1 1 66 150 A 84 84 0 1 1 234 150 Z"
          fill="#F5A623"
          opacity={voiceState === 'listening' ? 0.42 : 0.28}
          filter="url(#orbTurmericGlow)"
        />

        {/* Lagged echoing thin brass ring */}
        <path
          ref={brassRingRef}
          d="M 245 150 A 95 95 0 1 1 55 150 A 95 95 0 1 1 245 150 Z"
          fill="none"
          stroke="#B8893B"
          strokeWidth="1.35"
          strokeOpacity="0.58"
        />

        {/* Main fluid organic blob */}
        <path
          ref={mainPathRef}
          d="M 234 150 A 84 84 0 1 1 66 150 A 84 84 0 1 1 234 150 Z"
          fill="url(#servoxOrbGrad)"
          className="transition-opacity duration-200 group-hover:opacity-95"
        />

        {/* Liquid inner gloss crescent */}
        <path
          d="M 105 112 C 122 86, 166 78, 192 96 C 172 96, 134 104, 114 134 C 102 132, 98 122, 105 112 Z"
          fill="url(#servoxGlossGrad)"
        />

        {/* Orbiting turmeric spice particles during processing */}
        <g ref={spiceGroupRef} opacity="0">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle
              key={i}
              cx={CX}
              cy={CY}
              r={i % 2 === 0 ? 3.2 : 2.3}
              fill={i % 2 === 0 ? '#F5A623' : '#B8893B'}
            />
          ))}
        </g>
      </svg>
    </button>
  );
}
