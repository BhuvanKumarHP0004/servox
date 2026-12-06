import { useId } from 'react';

export function BrassPassRail() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-[-10px] right-[-10px] top-[18px] z-0 flex items-center">
      <div className="relative z-10 flex h-8 w-5 shrink-0 flex-col items-center justify-between rounded-l-[5px] border border-[#7A561E] bg-gradient-to-b from-brass-light via-brass to-[#7A561E] py-1 shadow-md">
        <span className="h-1.5 w-1.5 rounded-full bg-tamarind/70 ring-1 ring-brass-light/60" />
        <span className="h-1.5 w-1.5 rounded-full bg-tamarind/70 ring-1 ring-brass-light/60" />
      </div>
      <div className="relative flex-1">
        <div className="teak-rail-backing h-[26px] w-full rounded-[2px]" />
        <div className="brass-rail-bar absolute inset-x-0 top-[5px] h-[15px]" />
      </div>
      <div className="relative z-10 flex h-8 w-5 shrink-0 flex-col items-center justify-between rounded-r-[5px] border border-[#7A561E] bg-gradient-to-b from-brass-light via-brass to-[#7A561E] py-1 shadow-md">
        <span className="h-1.5 w-1.5 rounded-full bg-tamarind/70 ring-1 ring-brass-light/60" />
        <span className="h-1.5 w-1.5 rounded-full bg-tamarind/70 ring-1 ring-brass-light/60" />
      </div>
    </div>
  );
}

export function BrassSpringClip() {
  const uid = useId().replace(/:/g, '');
  const bodyGradId = `brass-clip-body-${uid}`;
  const lipGradId = `brass-clip-lip-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-[14px] left-1/2 z-30 -translate-x-1/2"
      style={{ filter: 'drop-shadow(0 4px 5px rgba(30, 22, 18, 0.28))' }}
    >
      <svg width="64" height="34" viewBox="0 0 64 34" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={bodyGradId} x1="0" y1="6" x2="64" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B8893B" />
            <stop offset="28%" stopColor="#DFC07A" />
            <stop offset="52%" stopColor="#B8893B" />
            <stop offset="76%" stopColor="#DFC07A" />
            <stop offset="100%" stopColor="#7A561E" />
          </linearGradient>
          <linearGradient id={lipGradId} x1="10" y1="22" x2="54" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7A561E" />
            <stop offset="50%" stopColor="#DFC07A" />
            <stop offset="100%" stopColor="#6D4B19" />
          </linearGradient>
        </defs>
        <path d="M23 11V6.5C23 4 25.2 2 28 2h8c2.8 0 5 2 5 4.5V11" stroke="#7A561E" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M23.5 10.5V6.5C23.5 4.4 25.4 2.7 28 2.7h8c2.6 0 4.5 1.7 4.5 3.8v4" stroke="#DFC07A" strokeWidth="1.2" strokeLinecap="round" />
        <rect x="10" y="9" width="44" height="19" rx="4" fill={`url(#${bodyGradId})`} stroke="#6D4B19" strokeWidth="1.4" />
        <line x1="13" y1="12" x2="51" y2="12" stroke="#FAF6F0" strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" />
        <rect x="14" y="23" width="36" height="5.5" rx="2.5" fill={`url(#${lipGradId})`} stroke="#593B1E" strokeWidth="1" />
        <circle cx="19" cy="18" r="2.2" fill="#593B1E" />
        <circle cx="18.6" cy="17.5" r="0.9" fill="#DFC07A" />
        <circle cx="45" cy="18" r="2.2" fill="#593B1E" />
        <circle cx="44.6" cy="17.5" r="0.9" fill="#DFC07A" />
      </svg>
    </div>
  );
}

export function BrassCornerOrnament({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const rotation =
    position === 'tl' ? 'rotate-0' : position === 'tr' ? 'rotate-90' : position === 'br' ? 'rotate-180' : '-rotate-90';
  const posClasses =
    position === 'tl' ? '-top-[3px] -left-[3px]' : position === 'tr' ? '-top-[3px] -right-[3px]' : position === 'br' ? '-bottom-[3px] -right-[3px]' : '-bottom-[3px] -left-[3px]';

  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" className={`pointer-events-none absolute z-10 ${posClasses} ${rotation}`}>
      <path d="M1 15V3a2 2 0 0 1 2-2h12" stroke="#B8893B" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M5 13V6a1 1 0 0 1 1-1h7" stroke="#DFC07A" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="5.5" cy="5.5" r="1.6" fill="#B8893B" />
    </svg>
  );
}

export function ThermalBarcode({ kotNumber }: { kotNumber: string }) {
  const seed = kotNumber.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 0);
  const widths = [2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 2, 3, 1, 2, 1];

  return (
    <div aria-hidden="true" className="flex h-5 items-stretch gap-[1.5px] opacity-70">
      {widths.map((base, idx) => {
        const w = ((base + seed + idx) % 3) + 1;
        return <span key={idx} className="block rounded-[0.5px] bg-tamarind" style={{ width: `${w}px` }} />;
      })}
    </div>
  );
}
