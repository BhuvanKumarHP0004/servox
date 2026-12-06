import type { SVGProps } from 'react';

export function PlateIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 64 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <ellipse cx="32" cy="28" rx="22" ry="11" />
      <ellipse cx="32" cy="28" rx="13" ry="6" opacity="0.65" />
      <path d="M12 15v19" opacity="0.55" />
      <path d="M9.5 15v6a2.5 2.5 0 0 0 5 0v-6" opacity="0.55" />
      <path d="M52 15v19" opacity="0.55" />
      <path d="M52 15c2 1.8 2.5 5 0 7" opacity="0.55" />
    </svg>
  );
}
