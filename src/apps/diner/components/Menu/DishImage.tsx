import { useEffect, useMemo, useState } from 'react';

interface DishImageProps {
  src: string;
  fallbackUrls: string[];
  alt: string;
  dishName: string;
  className?: string;
  size?: number;
  fillWidth?: boolean;
  height?: number;
  soldOut?: boolean;
}

export function DishImage({
  src,
  fallbackUrls,
  alt,
  dishName,
  className = '',
  size = 132,
  fillWidth = false,
  height,
  soldOut = false,
}: DishImageProps) {
  const candidates = useMemo(() => [src, ...fallbackUrls], [src, fallbackUrls]);
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [allFailed, setAllFailed] = useState(false);

  // Reset state if primary src changes
  useEffect(() => {
    setCandidateIdx(0);
    setLoaded(false);
    setAllFailed(false);
  }, [src]);

  // Preload check so broken URLs never flash an empty frame
  useEffect(() => {
    if (allFailed || candidateIdx >= candidates.length) return;
    let active = true;
    const probe = new Image();
    probe.decoding = 'async';
    probe.src = candidates[candidateIdx];

    probe.onload = () => {
      if (active) setLoaded(true);
    };
    probe.onerror = () => {
      if (!active) return;
      if (candidateIdx + 1 < candidates.length) {
        setCandidateIdx((prev) => prev + 1);
      } else {
        setAllFailed(true);
        setLoaded(true);
      }
    };

    return () => {
      active = false;
    };
  }, [allFailed, candidateIdx, candidates]);

  const initial = dishName.trim().charAt(0).toUpperCase() || 'S';

  const boxStyle = fillWidth
    ? { width: '100%', height: height ?? 164 }
    : { width: size, height: height ?? size };

  return (
    <div
      style={boxStyle}
      className={`relative overflow-hidden bg-turmeric/15 ${className}`}
    >
      {/* Warm sepia-turmeric shimmer while loading (never gray) */}
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, rgba(245,166,35,0.28), rgba(217,203,180,0.45))',
          }}
        />
      )}

      {!allFailed && candidateIdx < candidates.length ? (
        <img
          src={candidates[candidateIdx]}
          alt={alt}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (candidateIdx + 1 < candidates.length) {
              setCandidateIdx((prev) => prev + 1);
            } else {
              setAllFailed(true);
            }
          }}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          } ${soldOut ? 'soldout-sepia' : ''}`}
        />
      ) : (
        /* Final hand-drawn SVG thali/plate illustration fallback */
        <svg
          viewBox="0 0 140 140"
          role="img"
          aria-label={alt}
          className={`w-full h-full ${soldOut ? 'soldout-sepia' : ''}`}
        >
          <defs>
            <radialGradient id={`thali-${initial}`} cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFDF9" />
              <stop offset="65%" stopColor="#F1E4CF" />
              <stop offset="100%" stopColor="#D9CBB4" />
            </radialGradient>
          </defs>
          <rect width="140" height="140" fill="#F5EBDC" />
          <circle
            cx="70"
            cy="70"
            r="56"
            fill={`url(#thali-${initial})`}
            stroke="#B8893B"
            strokeWidth="2.5"
          />
          <circle
            cx="70"
            cy="70"
            r="45"
            fill="none"
            stroke="#1E1612"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.35"
          />
          <circle cx="48" cy="48" r="10" fill="#E85D24" opacity="0.22" />
          <circle cx="94" cy="48" r="9" fill="#2A7B4F" opacity="0.22" />
          <circle cx="92" cy="92" r="11" fill="#F5A623" opacity="0.26" />
          <text
            x="70"
            y="82"
            textAnchor="middle"
            className="fraunces-display"
            fill="#1E1612"
            fontSize="40"
            fontWeight="600"
          >
            {initial}
          </text>
        </svg>
      )}
    </div>
  );
}
