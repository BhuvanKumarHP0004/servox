interface IconProps {
  className?: string;
}

export function MicIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M5.5 10.5a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17v4.5" />
      <path d="M8.5 21.5h7" />
    </svg>
  );
}

export function WaveformStopIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4.5 12v0M8 8.5v7M12 5.5v13M16 9v6M19.5 12v0" />
    </svg>
  );
}

export function MenuBookIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4.5 5.5c2.2-1 5.1-.8 7.5.7 2.4-1.5 5.3-1.7 7.5-.7v13c-2.2-.9-5.1-.7-7.5.8-2.4-1.5-5.3-1.7-7.5-.8v-13Z" />
      <path d="M12 6.2v13.1" />
      <path d="M7.2 9.8h2.4M7.2 13.1h2.4M14.6 9.8h2.4" />
    </svg>
  );
}

export function StarBrassIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2.7l2.7 5.7 6.2.8-4.5 4.3 1.1 6.2L12 16.7l-5.5 3 1.1-6.2-4.5-4.3 6.2-.8L12 2.7z" />
    </svg>
  );
}

export function ChiliIcon({ className = 'w-3 h-3' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M15.5 3.5c.8 1.4.8 2.8-.2 4" />
      <path d="M14 7.5c3.5 1 4.2 5.2 1.6 8.8-2.4 3.2-6.8 4.8-10.1 4.1 2.2-2.2 3.3-4.6 3.7-7.7.4-3.1 2.2-5.9 4.8-5.2Z" />
    </svg>
  );
}

export function PlusIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 5.5v13M5.5 12h13" />
    </svg>
  );
}

export function MinusIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5.5 12h13" />
    </svg>
  );
}

export function CloseIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  );
}

export function SparkNoteIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3.5l1.8 5.2L19 10.5l-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8L12 3.5Z" />
      <path d="M19 17l.7 2 .3.1 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" />
    </svg>
  );
}

export function DietaryMark({ veg, className = 'w-3.5 h-3.5' }: { veg: boolean; className?: string }) {
  const colorClass = veg ? 'text-cardamom border-cardamom' : 'text-chili border-chili';
  const dotClass = veg ? 'bg-cardamom' : 'bg-chili';
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[3px] border-[1.5px] ${colorClass} ${className}`}
      aria-label={veg ? 'Vegetarian' : 'Non-vegetarian'}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
    </span>
  );
}

export function ReceiptIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5.5 3.5h13v17l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.1-1.5-2.2 1.5v-17Z" />
      <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4" />
    </svg>
  );
}
