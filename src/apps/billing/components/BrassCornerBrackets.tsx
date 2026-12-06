export function BrassCornerBrackets({ inset = 'inset-0' }: { inset?: string }) {
  return (
    <div
      className={`pointer-events-none absolute ${inset} z-10`}
      aria-hidden="true"
    >
      <span className="absolute left-0 top-0 h-4 w-4 rounded-tl-[4px] border-l-2 border-t-2 border-brass" />
      <span className="absolute right-0 top-0 h-4 w-4 rounded-tr-[4px] border-r-2 border-t-2 border-brass" />
      <span className="absolute bottom-0 left-0 h-4 w-4 rounded-bl-[4px] border-b-2 border-l-2 border-brass" />
      <span className="absolute bottom-0 right-0 h-4 w-4 rounded-br-[4px] border-b-2 border-r-2 border-brass" />
    </div>
  );
}
