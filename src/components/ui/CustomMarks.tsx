import clsx from 'clsx';

/**
 * Custom Indian-style dietary mark:
 * Veg = Cardamom Sage square with circular dot.
 * Non-Veg = Terracotta Clay square with triangle mark (shape + color, never color alone).
 */
export function VegDot({ veg, size = 14, className }: { veg: boolean; size?: number; className?: string }) {
  const strokeColor = veg ? '#4A6B53' : '#C85A32';
  const label = veg ? 'Vegetarian' : 'Non-Vegetarian';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      role="img"
      aria-label={label}
      className={clsx('shrink-0 inline-block', className)}
    >
      <title>{label}</title>
      <rect
        x="1.25"
        y="1.25"
        width="13.5"
        height="13.5"
        rx="2.5"
        stroke={strokeColor}
        strokeWidth="1.5"
        fill="#FFFDF9"
      />
      {veg ? (
        <circle cx="8" cy="8" r="3.4" fill={strokeColor} />
      ) : (
        <polygon points="8,4.2 12,11.3 4,11.3" fill={strokeColor} />
      )}
    </svg>
  );
}

/**
 * Engraved brass star emblem stamp with double ring and fine radial ticks.
 */
export function EngravedStarEmblem({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const ticks = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={clsx('shrink-0', className)}
    >
      <circle cx="16" cy="16" r="14.5" stroke="#B8893B" strokeWidth="1" strokeOpacity="0.85" />
      <circle
        cx="16"
        cy="16"
        r="11.5"
        stroke="#B8893B"
        strokeWidth="0.9"
        strokeDasharray="1.8 1.4"
        strokeOpacity="0.8"
      />
      {ticks.map((deg) => (
        <line
          key={deg}
          x1="16"
          y1="2.2"
          x2="16"
          y2="4"
          stroke="#B8893B"
          strokeWidth="0.9"
          strokeLinecap="round"
          transform={`rotate(${deg} 16 16)`}
        />
      ))}
      <path
        d="M16 7.8L18.1 12.6L23.3 13.1L19.4 16.6L20.5 21.7L16 19.1L11.5 21.7L12.6 16.6L8.7 13.1L13.9 12.6L16 7.8Z"
        fill="#F5A623"
        stroke="#231712"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Custom engraved brass corner brackets for featured showcase cards.
 */
export function CornerBrackets({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={clsx('pointer-events-none absolute inset-1.5', className)}>
      <svg className="absolute top-0 left-0 w-3 h-3" viewBox="0 0 12 12" fill="none">
        <path d="M1 11V2C1 1.45 1.45 1 2 1H11" stroke="#B8893B" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      <svg className="absolute top-0 right-0 w-3 h-3" viewBox="0 0 12 12" fill="none">
        <path d="M11 11V2C11 1.45 10.55 1 10 1H1" stroke="#B8893B" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      <svg className="absolute bottom-0 left-0 w-3 h-3" viewBox="0 0 12 12" fill="none">
        <path d="M1 1V10C1 10.55 1.45 11 2 11H11" stroke="#B8893B" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      <svg className="absolute bottom-0 right-0 w-3 h-3" viewBox="0 0 12 12" fill="none">
        <path d="M11 1V10C11 10.55 10.55 11 10 11H1" stroke="#B8893B" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/**
 * Hand-drawn wobbly underline used beneath active category pills or highlights.
 */
export function HandUnderline({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 8"
      fill="none"
      preserveAspectRatio="none"
      className={clsx('w-full h-1.5', className)}
    >
      <path
        d="M2,5.5 C22,2.2 52,6.8 78,3.6"
        stroke="#FFFDF9"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
    </svg>
  );
}

/**
 * Hand-drawn microphone glyph for the center tactile Voice Mic button.
 */
export function HandMicMark({
  className,
  stroke = '#FFFDF9',
}: {
  className?: string;
  stroke?: string;
}) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="9"
        y="3.5"
        width="6"
        height="10.5"
        rx="3"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M5.5 11.2C5.5 14.9 8.4 17.6 12 17.6C15.6 17.6 18.5 14.9 18.5 11.2"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M12 17.8V21" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9 21H15" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Hand-drawn ledger/booklet glyph for Browse Visual Menu tab.
 */
export function LedgerMark({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className={clsx('shrink-0', className)}
    >
      <rect x="2.5" y="2" width="13" height="14" rx="2" stroke="#231712" strokeWidth="1.4" />
      <path d="M5.5 2V16" stroke="#B8893B" strokeWidth="1.2" />
      <path d="M8 6.5H13M8 9.5H13M8 12.5H11.5" stroke="#231712" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
