import type { SVGProps } from 'react';

export function MicrophoneIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M5 10.5a7 7 0 0 0 14 0" />
      <path d="M12 17.5V21.5" />
      <path d="M8.5 21.5h7" />
    </svg>
  );
}

export function CheckStampIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" strokeWidth={2} />
      <path d="m8.2 12.2 2.6 2.6 5.2-5.4" />
    </svg>
  );
}

export function ClockAlertIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5l3 1.8" />
    </svg>
  );
}

export function ClocheIllustration(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...props}>
      <path d="M52 24c-2.5-4.5 2.5-7.5 0-12" stroke="#B8893B" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
      <path d="M70 20c-2.5-5 2.5-8.5 0-14" stroke="#2A7B4F" strokeWidth="1.7" strokeLinecap="round" opacity="0.8" />
      <path d="M88 24c-2.5-4.5 2.5-7.5 0-12" stroke="#B8893B" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
      <circle cx="70" cy="31" r="4" stroke="#1E1612" strokeWidth="1.75" fill="#DFC07A" fillOpacity="0.45" />
      <path d="M64 36h12" stroke="#1E1612" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M32 66c0-18.5 17-30 38-30s38 11.5 38 30" stroke="#1E1612" strokeWidth="1.85" strokeLinecap="round" />
      <path d="M44 58c3-9 10-14 18-16" stroke="#B8893B" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 4" />
      <path d="M95 57c-1.5-5-4.5-9-8.5-12" stroke="#1E1612" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" />
      <path d="M20 66h100" stroke="#1E1612" strokeWidth="2" strokeLinecap="round" />
      <path d="M24 66c2 5.5 7 9 14 9h64c7 0 12-3.5 14-9" stroke="#1E1612" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M46 75l4 5h40l4-5" stroke="#B8893B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
