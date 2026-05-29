'use client';

import { formatCurrency, formatPercent } from '@/lib/formatters';
import { getNetBalanceTone, netBalanceTextClass } from '@/lib/financeStats';
import { cn } from '@/lib/utils';
import type {
  PeriodTables,
  FinancialPeriodRow,
  ContributionsPeriodRow,
  AttendancePeriodRow,
} from '@/services/reports.service';
type ReportType =
  | 'financial-summary'
  | 'income-statement'
  | 'contributions'
  | 'attendance'
  | 'members'
  | 'budget-performance';

type PeriodTablesPanelProps = {
  reportType: ReportType;
  tables: PeriodTables;
  loading?: boolean;
};

export function PeriodTablesPanel({ reportType, tables, loading }: PeriodTablesPanelProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-200/60 dark:bg-slate-700/40" />
        ))}
      </div>
    );
  }

  if (reportType === 'members') return null;

  const showFinancial = reportType === 'financial-summary' || reportType === 'income-statement';
  const showContributions = reportType === 'contributions';
  const showAttendance = reportType === 'attendance';
  const showBudget = reportType === 'budget-performance';

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        Breakdown for {tables.period.startDate} to {tables.period.endDate} (inclusive).
      </p>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {showFinancial && (
          <>
            <PeriodTableCard title="Monthly" subtitle="By calendar month">
              <FinancialPeriodTable rows={tables.financial.monthly} />
            </PeriodTableCard>
            <PeriodTableCard title="Quarterly" subtitle="By fiscal quarter">
              <FinancialPeriodTable rows={tables.financial.quarterly} />
            </PeriodTableCard>
            <PeriodTableCard title="Annual" subtitle="By year">
              <FinancialPeriodTable rows={tables.financial.annual} />
            </PeriodTableCard>
          </>
        )}
        {showContributions && (
          <>
            <PeriodTableCard title="Monthly" subtitle="Contributions by due month">
              <ContributionsPeriodTable rows={tables.contributions.monthly} />
            </PeriodTableCard>
            <PeriodTableCard title="Quarterly" subtitle="By quarter">
              <ContributionsPeriodTable rows={tables.contributions.quarterly} />
            </PeriodTableCard>
            <PeriodTableCard title="Annual" subtitle="By year">
              <ContributionsPeriodTable rows={tables.contributions.annual} />
            </PeriodTableCard>
          </>
        )}
        {showAttendance && (
          <>
            <PeriodTableCard title="Monthly" subtitle="Events by month">
              <AttendancePeriodTable rows={tables.attendance.monthly} />
            </PeriodTableCard>
            <PeriodTableCard title="Quarterly" subtitle="By quarter">
              <AttendancePeriodTable rows={tables.attendance.quarterly} />
            </PeriodTableCard>
            <PeriodTableCard title="Annual" subtitle="By year">
              <AttendancePeriodTable rows={tables.attendance.annual} />
            </PeriodTableCard>
          </>
        )}
        {showBudget && (
          <>
            <PeriodTableCard title="Monthly" subtitle="Transactions in range">
              <FinancialPeriodTable rows={tables.financial.monthly} />
            </PeriodTableCard>
            <PeriodTableCard title="Quarterly" subtitle="Spending trend">
              <FinancialPeriodTable rows={tables.financial.quarterly} />
            </PeriodTableCard>
            <PeriodTableCard title="Annual" subtitle="Yearly totals">
              <FinancialPeriodTable rows={tables.financial.annual} />
            </PeriodTableCard>
          </>
        )}
      </div>
    </div>
  );
}

function PeriodTableCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden flex flex-col min-h-0">
      <div className="border-b border-[var(--border)] px-4 py-3 bg-slate-50/50 dark:bg-white/[.02]">
        <h4 className="font-semibold text-sm">{title}</h4>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      <div className="overflow-x-auto flex-1 p-2">{children}</div>
    </div>
  );
}

function FinancialPeriodTable({ rows }: { rows: FinancialPeriodRow[] }) {
  if (!rows.length) return <EmptyPeriodRows />;
  return (
    <table className="w-full text-sm min-w-[280px]">
      <thead>
        <tr className="text-xs text-slate-500 uppercase">
          <th className="text-left py-2 px-2 font-medium">Period</th>
          <th className="text-right py-2 px-2 font-medium">Income</th>
          <th className="text-right py-2 px-2 font-medium">Expenses</th>
          <th className="text-right py-2 px-2 font-medium">Net</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const tone = getNetBalanceTone(r.net, { referenceAmount: r.income });
          return (
            <tr key={r.periodKey} className="border-t border-[var(--border)]">
              <td className="py-2 px-2 font-medium">{r.label}</td>
              <td className="py-2 px-2 text-right text-emerald-600">{formatCurrency(r.income)}</td>
              <td className="py-2 px-2 text-right text-red-600">{formatCurrency(r.expenses)}</td>
              <td className={cn('py-2 px-2 text-right font-semibold', netBalanceTextClass(tone))}>
                {formatCurrency(r.net)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function ContributionsPeriodTable({ rows }: { rows: ContributionsPeriodRow[] }) {
  if (!rows.length) return <EmptyPeriodRows />;
  return (
    <table className="w-full text-sm min-w-[280px]">
      <thead>
        <tr className="text-xs text-slate-500 uppercase">
          <th className="text-left py-2 px-2 font-medium">Period</th>
          <th className="text-right py-2 px-2 font-medium">Paid</th>
          <th className="text-right py-2 px-2 font-medium">Due</th>
          <th className="text-right py-2 px-2 font-medium">Rate</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.periodKey} className="border-t border-[var(--border)]">
            <td className="py-2 px-2 font-medium">{r.label}</td>
            <td className="py-2 px-2 text-right text-emerald-600">{formatCurrency(r.totalPaid)}</td>
            <td className="py-2 px-2 text-right">{formatCurrency(r.totalDue)}</td>
            <td className="py-2 px-2 text-right font-medium">{formatPercent(r.collectionRate)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function AttendancePeriodTable({ rows }: { rows: AttendancePeriodRow[] }) {
  if (!rows.length) return <EmptyPeriodRows />;
  return (
    <table className="w-full text-sm min-w-[200px]">
      <thead>
        <tr className="text-xs text-slate-500 uppercase">
          <th className=" text-left py-2 px-2 font-medium">Period</th>
          <th className="text-center py-2 px-2 font-medium">Events</th>
          <th className="text-right py-2 px-2 font-medium">Avg rate</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.periodKey} className="border-t border-[var(--border)]">
            <td className="py-2 px-2 font-medium">{r.label}</td>
            <td className="py-2 px-2 text-center">{r.eventCount}</td>
            <td className="py-2 px-2 text-right font-medium text-purple-600">{formatPercent(r.attendanceRate)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function EmptyPeriodRows() {
  return <p className="text-sm text-slate-400 text-center py-6 px-2">No data in this period</p>;
}
