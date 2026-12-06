import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { DISH_IMAGES } from '../../data/dishImages';

export interface DishImageProps {
  imageKey: string;
  name: string;
  sizeClass?: string;
  className?: string;
  desaturated?: boolean;
  priority?: boolean;
}

/**
 * Circular overhead dish photo with a 2px Brushed Brass ring, flat-linen loading state,
 * 6s timeout fallback, and a hand-drawn terracotta plate SVG fallback with Fraunces italic initial.
 */
export function DishImage({
  imageKey,
  name,
  sizeClass = 'w-16 h-16',
  className,
  desaturated = false,
  priority = false,
}: DishImageProps) {
  const src = DISH_IMAGES[imageKey] ?? '';
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'fallback'>(
    src ? 'loading' : 'fallback'
  );

  useEffect(() => {
    if (!src) {
      setStatus('fallback');
      return;
    }
    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      setStatus('loaded');
      return;
    }
    setStatus('loading');
    const timer = window.setTimeout(() => {
      setStatus((prev) => (prev === 'loading' ? 'fallback' : prev));
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [src]);

  const initial = name.trim().charAt(0).toUpperCase() || 'S';

  return (
    <div
      className={clsx(
        'relative rounded-full overflow-hidden border-2 border-brass bg-linen shrink-0 select-none',
        'shadow-[0_3px_10px_rgba(35,23,18,0.16)]',
        sizeClass,
        desaturated && 'grayscale opacity-65',
        className
      )}
    >
      {status !== 'fallback' && src ? (
        <img
          ref={imgRef}
          src={src}
          alt={name}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('fallback')}
          className={clsx(
            'h-full w-full object-cover transition-opacity duration-200',
            status === 'loaded' ? 'opacity-100' : 'opacity-0'
          )}
        />
      ) : (
        <svg
          viewBox="0 0 80 80"
          role="img"
          aria-label={name}
          className="h-full w-full"
        >
          <rect width="80" height="80" fill="#F6F1E9" />
          <circle cx="40" cy="40" r="33" fill="#FFFDF9" stroke="#B8893B" strokeWidth="1.6" />
          <circle cx="40" cy="40" r="24" fill="#C85A32" fillOpacity="0.16" stroke="#C85A32" strokeWidth="1.4" />
          <circle cx="40" cy="40" r="20" fill="none" stroke="#B8893B" strokeWidth="0.7" strokeDasharray="2 2" />
          <text
            x="40"
            y="49"
            textAnchor="middle"
            fill="#231712"
            fontFamily="Fraunces, Georgia, serif"
            fontStyle="italic"
            fontWeight="600"
            fontSize="26"
          >
            {initial}
          </text>
        </svg>
      )}
    </div>
  );
}
