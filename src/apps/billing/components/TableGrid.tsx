import { useCallback, useRef } from 'react';
import type { TableBill } from '../types';
import { BrassCornerBrackets } from './BrassCornerBrackets';
import { TableBox } from './TableBox';

interface TableGridProps {
  tables: TableBill[];
  nowMs: number;
  selectedTableId: number | null;
  onSelectTable: (tableId: number) => void;
  onPrintBill: (tableId: number) => void;
  onMarkPaid: (tableId: number) => void;
}

export function TableGrid({
  tables,
  nowMs,
  selectedTableId,
  onSelectTable,
  onPrintBill,
  onMarkPaid,
}: TableGridProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);

  const handleKeyNavigate = useCallback(
    (currentGridIndex: number, key: string) => {
      const total = tables.length;
      const width = window.innerWidth;
      const cols = width >= 1700 ? 4 : width >= 1280 ? 3 : 2;
      let nextIndex = currentGridIndex;

      if (key === 'ArrowRight') {
        nextIndex = (currentGridIndex + 1) % total;
      } else if (key === 'ArrowLeft') {
        nextIndex = (currentGridIndex - 1 + total) % total;
      } else if (key === 'ArrowDown') {
        if (currentGridIndex + cols < total) {
          nextIndex = currentGridIndex + cols;
        }
      } else if (key === 'ArrowUp') {
        if (currentGridIndex - cols >= 0) {
          nextIndex = currentGridIndex - cols;
        }
      }

      if (nextIndex !== currentGridIndex && gridRef.current) {
        const el = gridRef.current.querySelector<HTMLElement>(
          `[data-table-index="${nextIndex}"]`
        );
        el?.focus();
      }
    },
    [tables.length]
  );

  return (
    <section
      aria-label="Café floor tables 01 to 12"
      className="relative rounded-[24px] p-4 xl:p-5"
    >
      <BrassCornerBrackets />

      <div
        ref={gridRef}
        className="grid grid-cols-2 items-stretch gap-5 xl:grid-cols-3 xl:gap-6 wide:grid-cols-4"
      >
        {tables.map((table, idx) => (
          <TableBox
            key={table.id}
            table={table}
            gridIndex={idx}
            nowMs={nowMs}
            isSelected={selectedTableId === table.id}
            onSelect={onSelectTable}
            onPrintBill={onPrintBill}
            onMarkPaid={onMarkPaid}
            onKeyNavigate={handleKeyNavigate}
          />
        ))}
      </div>
    </section>
  );
}
