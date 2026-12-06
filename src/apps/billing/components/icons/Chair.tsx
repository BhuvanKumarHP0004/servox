import type { SVGProps } from 'react';

export function ChairIcon(props: SVGProps<SVGSVGElement>) {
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
      <path d="M7 4v10h10V4" />
      <path d="M6 14h12v3H6z" />
      <path d="M8 17v4" />
      <path d="M16 17v4" />
    </svg>
  );
}
