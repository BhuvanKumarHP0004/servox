export function SoldOutStamp() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-1 top-14 z-20 flex items-center justify-center"
    >
      <div
        className="-rotate-12 px-2.5 py-1 border-[2.5px] border-double border-chili bg-diner-paper-raised/85 text-chili font-serif font-bold text-[10.5px] tracking-[0.14em] uppercase text-center shadow-sm"
        style={{
          mixBlendMode: 'multiply',
          maskImage:
            'radial-gradient(circle at 12% 30%, rgba(0,0,0,0.85) 0%, black 35%, rgba(0,0,0,0.88) 70%, black 100%)',
        }}
      >
        SOLD OUT FOR TODAY
      </div>
    </div>
  );
}
