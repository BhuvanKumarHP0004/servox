/**
 * Full-viewport tactile paper grain overlay using an inline SVG feTurbulence filter.
 * Positioned above the linen canvas & slips (z-30) and below modal/drawer content (z-40+).
 */
export function GrainOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      style={{ mixBlendMode: 'multiply', opacity: 0.45 }}
    >
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <filter id="servox-linen-grain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves={3}
            seed={7}
            stitchTiles="stitch"
            result="noise"
          />
          <feColorMatrix
            type="matrix"
            in="noise"
            values="
              0.35 0 0 0 0.62
              0.32 0 0 0 0.58
              0.28 0 0 0 0.50
              0.42 0.42 0.42 0 0.06
            "
            result="warmGrain"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#servox-linen-grain)" />
      </svg>
    </div>
  );
}
