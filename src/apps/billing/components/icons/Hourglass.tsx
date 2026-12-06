import type { SVGProps } from 'react';

export function HourglassIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M7 4h10" />
      <path d="M7 20h10" />
      <path d="M8 4v3.8a4.2 4.2 0 0 0 1.8 3.45L12 12l2.2-.75A4.2 4.2 0 0 0 16 7.8V4" />
      <path d="M8 20v-3.8a4.2 4.2 0 0 1 1.8-3.45L12 12l2.2.75A4.2 4.2 0 0 1 16 16.2V20" />
    </svg>
  );
}
