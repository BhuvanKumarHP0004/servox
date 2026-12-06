import { formatTableLabel } from '../../../lib/servoxApi';
import { useServox } from '../../store/useServox';

export function ContextPill() {
  const { state } = useServox();

  return (
    <div className="mt-1 inline-flex items-center gap-2 px-3.5 py-2 bg-diner-paper-raised border border-brass/35 shadow-paper paper-cut-a -rotate-[0.6deg] min-h-[40px]">
      <span className="w-2 h-2 rounded-full bg-diner-saffron shrink-0" aria-hidden="true" />
      <span className="text-xs leading-none text-ink tracking-tight whitespace-nowrap">
        <span className="font-sans font-semibold">{formatTableLabel(state.tableNumber)}</span>
        <span className="mx-1.5 text-brass">•</span>
        <span className="font-sans text-ink/75">Welcome to </span>
        <span className="font-serif italic font-semibold text-sm text-ink">Servox</span>
      </span>
    </div>
  );
}
