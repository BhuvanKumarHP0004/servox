import { useCallback, useRef } from 'react';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { ZONES } from '../data/seedTables';
import type { TableData, Zone } from '../types';
import { TableBox } from './TableBox';

function zoneSummaryLabel(zoneTables: TableData[]): string {
  const actionCount = zoneTables.filter((t) => t.state === 'collect' || t.state === 'bill').length;
  if (actionCount === 0) return 'All clear';
  if (actionCount === 1) return '1 needs action';
  return `${actionCount} need action`;
}

export function TableGrid({
  tables,
  nowMs,
  highlightedTableId,
  onMarkCollected,
  onMarkPaid,
}: {
  tables: TableData[];
  nowMs: number;
  highlightedTableId: number | null;
  onMarkCollected: (tableId: number) => void;
  onMarkPaid: (tableId: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isWide1600 = useMediaQuery('(min-width: 1600px)');
  const isThreeCol = useMediaQuery('(min-width: 1280px)');

  const zoneMap: Record<Zone, TableData[]> = {
    'indoor-a': tables.filter((t) => t.zone === 'indoor-a'),
    out: tables.filter((t) => t.zone === 'out'),
    terrace: tables.filter((t) => t.zone === 'terrace'),
  };
  const orderedIds = tables.map((t) => t.id);

  const handleKeyNavigate = useCallback(
    (currentGridIndex: number, key: string) => {
      const total = orderedIds.length;
      const cols = isWide1600 ? 6 : isThreeCol ? 3 : 2;
      let nextIdx = currentGridIndex;
      if (key === 'ArrowRight') nextIdx = (currentGridIndex + 1) % total;
      else if (key === 'ArrowLeft') nextIdx = (currentGridIndex - 1 + total) % total;
      else if (key === 'ArrowDown' && currentGridIndex + cols < total) nextIdx = currentGridIndex + cols;
      else if (key === 'ArrowUp' && currentGridIndex - cols >= 0) nextIdx = currentGridIndex - cols;

      if (nextIdx !== currentGridIndex && containerRef.current) {
        containerRef.current.querySelector<HTMLElement>(`[data-table-index="${nextIdx}"]`)?.focus();
      }
    },
    [isThreeCol, isWide1600, orderedIds.length]
  );

  const renderZoneSection = (zoneId: Zone, gridClasses: string) => {
    const meta = ZONES.find((z) => z.id === zoneId)!;
    const list = zoneMap[zoneId];
    const summary = zoneSummaryLabel(list);
    const hasAlerts = list.some((t) => t.state === 'collect' || t.state === 'bill');

    return (
      <section key={zoneId} id={meta.sectionId} data-zone-section={zoneId} aria-labelledby={`${meta.sectionId}-heading`} className="scroll-mt-[126px]">
        <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-brass/70 pb-2">
          <h2 id={`${meta.sectionId}-heading`} className="fraunces-optical text-[24px] font-bold leading-tight text-tamarind xl:text-[26px]">
            {meta.title}
          </h2>
          <span className={`text-[14px] font-bold ${hasAlerts ? 'text-indigo-kot' : 'text-tamarind/70'}`}>{summary}</span>
        </div>

        <div className={`grid items-stretch gap-5 xl:gap-6 ${gridClasses}`}>
          {list.map((table) => {
            const idx = orderedIds.indexOf(table.id);
            return (
              <TableBox
                key={table.id}
                table={table}
                gridIndex={idx}
                nowMs={nowMs}
                isHighlighted={highlightedTableId === table.id}
                onMarkCollected={onMarkCollected}
                onMarkPaid={onMarkPaid}
                onKeyNavigate={handleKeyNavigate}
              />
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div ref={containerRef} className="flex flex-col gap-9">
      {renderZoneSection('indoor-a', 'grid-cols-2 xl:grid-cols-3 min-[1600px]:grid-cols-6')}
      <div className="flex flex-col gap-9 min-[1600px]:grid min-[1600px]:grid-cols-2 min-[1600px]:gap-6">
        {renderZoneSection('out', 'grid-cols-2 xl:grid-cols-3')}
        {renderZoneSection('terrace', 'grid-cols-2 xl:grid-cols-3')}
      </div>
    </div>
  );
}
