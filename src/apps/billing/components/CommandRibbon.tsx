import { formatClockHHMM } from '../lib/format';
import { DemoTriggerBar } from './DemoTriggerBar';
import { CountSummaryPill, SettledTotalPill } from './SummaryPill';

interface CommandRibbonProps {
  nowMs: number;
  runningCount: number;
  finalCount: number;
  todaySettled: number;
  noVacantHint: boolean;
  onMockRunningBill: () => void;
  onMockFinalBill: () => void;
  onResetFloor: () => void;
}

export function CommandRibbon({
  nowMs,
  runningCount,
  finalCount,
  todaySettled,
  noVacantHint,
  onMockRunningBill,
  onMockFinalBill,
  onResetFloor,
}: CommandRibbonProps) {
  return (
    <header className="bg-alabaster">
      <div className="mx-auto max-w-[1900px] px-6 xl:px-10">
        {/* Row 1: Title, cashier chip, clock & live summary pills */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2.5">
          <div className="flex flex-wrap items-center gap-2.5 xl:gap-3">
            <h1 className="fraunces-optical text-[21px] font-bold tracking-tight text-tamarind xl:text-[23px] wide:text-[26px]">
              Servox • Cashier &amp; Billing Ledger
            </h1>

            <div className="inline-flex min-h-[34px] items-center gap-2 rounded-full border border-brass/75 bg-cream px-3 py-1 text-[14px] font-bold text-tamarind">
              <span
                className="brass-hardware-vertical h-2.5 w-2.5 shrink-0 rounded-full border border-tamarind/25"
                aria-hidden="true"
              />
              <span>Desk 01 • Priya</span>
            </div>

            <time
              dateTime={formatClockHHMM(nowMs)}
              className="tabular-nums-strict inline-block min-w-[52px] text-[15px] font-bold text-tamarind/75"
              aria-label={`Current time ${formatClockHHMM(nowMs)}`}
            >
              {formatClockHHMM(nowMs)}
            </time>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CountSummaryPill
              label="Running Bills"
              count={runningCount}
              variant="running"
            />
            <CountSummaryPill
              label="Final Bills Ready"
              count={finalCount}
              variant="final"
            />
            <SettledTotalPill amountRupees={todaySettled} />
          </div>
        </div>

        {/* Row 2: Slim right-aligned Demo Trigger Bar */}
        <div className="flex items-center justify-end pb-2.5">
          <DemoTriggerBar
            noVacantHint={noVacantHint}
            onMockRunningBill={onMockRunningBill}
            onMockFinalBill={onMockFinalBill}
            onResetFloor={onResetFloor}
          />
        </div>
      </div>

      {/* Brass inlay double rule */}
      <div className="brass-double-rule w-full" aria-hidden="true" />
    </header>
  );
}
