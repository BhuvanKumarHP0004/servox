import type { OrderLine } from '../types';

export function BoxItemsBlock({ items, maxLines }: { items: OrderLine[]; maxLines: number }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-1 items-center rounded-[12px] border border-dashed border-paper-edge px-3 py-3">
        <p className="text-[14px] font-semibold text-tamarind/70">No active order</p>
      </div>
    );
  }

  const visibleItems = items.slice(0, maxLines);
  const overflowCount = Math.max(0, items.length - maxLines);

  return (
    <div className="flex flex-1 flex-col">
      <ul aria-label="Ordered dishes" className="divide-y divide-dashed divide-paper-edge">
        {visibleItems.map((line) => {
          const fullTitle =
            line.modifiers.length > 0 ? `${line.qty} × ${line.name} (${line.modifiers.join(', ')})` : `${line.qty} × ${line.name}`;
          return (
            <li key={line.id} title={fullTitle} className="flex items-center justify-between gap-2 py-1.5 first:pt-0.5 last:pb-0.5">
              <span className="min-w-0 truncate text-[14px] font-semibold text-tamarind xl:text-[15px]">
                <span className="tabular-nums-strict font-extrabold">{line.qty} × </span>
                <span>{line.name}</span>
              </span>
              {line.modifiers.length > 0 && (
                <span className="shrink-0 rounded-full border border-paper-edge bg-alabaster px-2 py-0.5 text-[14px] font-semibold leading-tight text-tamarind/70">
                  {line.modifiers[0]}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {overflowCount > 0 && (
        <p className="mt-1 border-t border-dashed border-paper-edge pt-1 text-[14px] font-semibold text-tamarind/70">
          +{overflowCount} more {overflowCount === 1 ? 'item' : 'items'}
        </p>
      )}
    </div>
  );
}
