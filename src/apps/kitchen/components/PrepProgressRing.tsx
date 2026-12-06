export function PrepProgressRing({ elapsedMinutes, isLate }: { elapsedMinutes: number; isLate: boolean }) {
  const radius = 11;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, Math.max(0.06, elapsedMinutes / 15));
  const dashOffset = circumference * (1 - progress);

  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
      <circle cx="14" cy="14" r={radius} fill="none" stroke="#1E1612" strokeOpacity="0.16" strokeWidth="3.2" />
      <circle
        cx="14"
        cy="14"
        r={radius}
        fill="none"
        stroke={isLate ? '#D9381E' : '#B8893B'}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 14 14)"
      />
    </svg>
  );
}
