'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { REPORTS_VIEW_ROLES } from '@/lib/constants';
import { hasAppRole } from '@/lib/roles';
import {
  BarChart3,
  FileText,
  HandCoins,
  CalendarCheck,
  Users,
  PiggyBank,
  Download,
  FileSpreadsheet,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton } from '@/components/shared/LoadingSkeleton';
import { formatCurrency, formatDate, formatPercent } from '@/lib/formatters';
import { getNetBalanceTone, netBalanceTextClass } from '@/lib/financeStats';
import { cn } from '@/lib/utils';
import {
  getFinancialSummary,
  getIncomeStatement,
  getContributionsReport,
  getAttendanceReport,
  getMemberReport,
  getBudgetPerformance,
  getPeriodTables,
} from '@/services/reports.service';
import { PeriodTablesPanel } from '@/components/reports/PeriodTablesPanel';
import { exportReport } from '@/lib/exportReport';
import { formatMemberStatus, memberFullName, voicePartLabel } from '@/lib/memberReport';
import type { MemberReportVoiceGroup } from '@/services/reports.service';
import { getPresetDateRange, type ReportPeriodPreset } from '@/lib/reportPeriods';
import type {
  FinancialSummary,
  IncomeStatement,
  ContributionsReport,
  AttendanceReport,
  MemberReport,
  BudgetPerformance,
} from '@/services/reports.service';

type ReportType =
  | 'financial-summary'
  | 'income-statement'
  | 'contributions'
  | 'attendance'
  | 'members'
  | 'budget-performance';

const reportCards: Array<{
  key: ReportType;
  title: string;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    key: 'financial-summary',
    title: 'Financial Summary',
    description: 'Overview of income, expenses, and net balance',
    icon: <BarChart3 className="h-6 w-6" />,
  },
  {
    key: 'income-statement',
    title: 'Income Statement',
    description: 'Detailed income vs expense breakdown',
    icon: <FileText className="h-6 w-6" />,
  },
  {
    key: 'contributions',
    title: 'Contributions Report',
    description: 'Per-member contribution status and totals',
    icon: <HandCoins className="h-6 w-6" />,
  },
  {
    key: 'attendance',
    title: 'Attendance Report',
    description: 'Event attendance rates and trends',
    icon: <CalendarCheck className="h-6 w-6" />,
  },
  {
    key: 'members',
    title: 'Membership Report',
    description: 'Member roster by voice part, status, and department',
    icon: <Users className="h-6 w-6" />,
  },
  {
    key: 'budget-performance',
    title: 'Budget Performance',
    description: 'Budget allocation vs actual spending',
    icon: <PiggyBank className="h-6 w-6" />,
  },
];

const REPORT_TITLES: Record<ReportType, string> = {
  'financial-summary': 'Financial Summary',
  'income-statement': 'Income Statement',
  contributions: 'Contributions Report',
  attendance: 'Attendance Report',
  members: 'Membership Report',
  'budget-performance': 'Budget Performance',
};

const iconColors: Record<ReportType, string> = {
  'financial-summary': 'text-emerald-500 bg-emerald-500/10',
  'income-statement': 'text-blue-500 bg-blue-500/10',
  contributions: 'text-amber-500 bg-amber-500/10',
  attendance: 'text-purple-500 bg-purple-500/10',
  members: 'text-rose-500 bg-rose-500/10',
  'budget-performance': 'text-cyan-500 bg-cyan-500/10',
};

const periodPresets: Array<{ key: ReportPeriodPreset; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: 'month', label: 'This month' },
  { key: 'quarter', label: 'This quarter' },
  { key: 'year', label: 'This year' },
  { key: 'custom', label: 'Custom range' },
];

export default function ReportsPage() {
  const router = useRouter();
  const role = useAuthStore((s) => s.user?.role);
  const hydrated = useAuthStore((s) => s.hydrated);

  const denied = hydrated && !!role && !hasAppRole(role, REPORTS_VIEW_ROLES);

  useEffect(() => {
    if (denied) router.replace('/dashboard');
  }, [denied, router]);

  const [activeReport, setActiveReport] = useState<ReportType | null>(null);
  const [periodPreset, setPeriodPreset] = useState<ReportPeriodPreset>('month');
  const defaultRange = getPresetDateRange('month');
  const [startDate, setStartDate] = useState(defaultRange.startDate);
  const [endDate, setEndDate] = useState(defaultRange.endDate);
  const [generate, setGenerate] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);

  const needsDates = activeReport !== 'members';
  const params = { startDate, endDate };
  const dateRangeValid = !needsDates || !!(startDate && endDate && startDate <= endDate);

  const queryEnabled = generate && activeReport !== null;

  const financialQ = useQuery({
    queryKey: ['report', 'financial-summary', params],
    queryFn: () => getFinancialSummary(params),
    enabled: queryEnabled && activeReport === 'financial-summary',
  });
  const incomeQ = useQuery({
    queryKey: ['report', 'income-statement', params],
    queryFn: () => getIncomeStatement(params),
    enabled: queryEnabled && activeReport === 'income-statement',
  });
  const contribQ = useQuery({
    queryKey: ['report', 'contributions', params],
    queryFn: () => getContributionsReport(params),
    enabled: queryEnabled && activeReport === 'contributions',
  });
  const attendanceQ = useQuery({
    queryKey: ['report', 'attendance', params],
    queryFn: () => getAttendanceReport(params),
    enabled: queryEnabled && activeReport === 'attendance',
  });
  const membersQ = useQuery({
    queryKey: ['report', 'members'],
    queryFn: getMemberReport,
    enabled: queryEnabled && activeReport === 'members',
  });
  const budgetQ = useQuery({
    queryKey: ['report', 'budget-performance', params],
    queryFn: () => getBudgetPerformance(params),
    enabled: queryEnabled && activeReport === 'budget-performance',
  });

  const periodTablesQ = useQuery({
    queryKey: ['report', 'period-tables', params],
    queryFn: () => getPeriodTables(params),
    enabled: queryEnabled && needsDates && dateRangeValid,
  });

  const activeQuery = {
    'financial-summary': financialQ,
    'income-statement': incomeQ,
    contributions: contribQ,
    attendance: attendanceQ,
    members: membersQ,
    'budget-performance': budgetQ,
  }[activeReport ?? 'financial-summary'];

  function handleSelect(key: ReportType) {
    if (activeReport === key) {
      setActiveReport(null);
      setGenerate(false);
    } else {
      setActiveReport(key);
      setGenerate(false);
    }
  }

  function applyPreset(preset: ReportPeriodPreset) {
    setPeriodPreset(preset);
    setGenerate(false);
    if (preset !== 'custom') {
      const range = getPresetDateRange(preset);
      setStartDate(range.startDate);
      setEndDate(range.endDate);
    }
  }

  function handleGenerate() {
    if (!dateRangeValid) {
      toast.error('End date must be on or after the start date.');
      return;
    }
    setGenerate(true);
  }

  function handleExport(format: 'pdf' | 'excel') {
    if (!activeReport || !activeQuery?.data?.success || activeQuery.data.data == null) {
      toast.error('Generate the report first.');
      return;
    }
    try {
      setExporting(format);
      exportReport(format, {
        reportType: activeReport,
        reportTitle: REPORT_TITLES[activeReport],
        period: needsDates ? { startDate, endDate } : undefined,
        data: activeQuery.data.data,
        periodTables: periodTablesQ.data?.data ?? null,
      });
      toast.success(`${format === 'pdf' ? 'PDF' : 'Excel'} report downloaded`);
    } catch (err) {
      console.error(err);
      toast.error(`Failed to export ${format.toUpperCase()} report`);
    } finally {
      setExporting(null);
    }
  }

  if (denied) return null;

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader title="Reports" description="Generate and export choir reports." />

      {/* Report Type Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {reportCards.map((card) => {
          const selected = activeReport === card.key;
          return (
            <button
              key={card.key}
              onClick={() => handleSelect(card.key)}
              className={cn(
                'rounded-2xl border bg-[var(--card)] p-5 text-left transition-all',
                selected
                  ? 'border-[var(--accent-400)] ring-2 ring-[var(--accent-400)]/30'
                  : 'border-[var(--border)] hover:border-[var(--accent-400)]/50',
              )}
            >
              <div className="flex items-start justify-between">
                <div className={cn('rounded-xl p-2.5', iconColors[card.key])}>
                  {card.icon}
                </div>
                {selected ? (
                  <ChevronUp className="h-4 w-4 text-[var(--accent-400)]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </div>
              <h3 className="mt-3 font-semibold">{card.title}</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {card.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Filter Panel */}
      {activeReport && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
          {needsDates && (
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Period</p>
              <div className="flex flex-wrap gap-2">
                {periodPresets.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => applyPreset(p.key)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-sm font-medium border transition-colors',
                      periodPreset === p.key
                        ? 'border-[var(--accent-400)] bg-[var(--accent-400)]/10 text-[var(--accent-500)]'
                        : 'border-[var(--border)] text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5',
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              {periodPreset === 'custom' && (
                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-4 pt-1">
                  <div className="flex-1 min-w-[140px]">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Start date</label>
                    <input
                      type="date"
                      value={startDate}
                      max={endDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setGenerate(false);
                      }}
                      className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                    />
                  </div>
                  <div className="flex-1 min-w-[140px]">
                    <label className="block text-xs font-medium text-slate-500 mb-1">End date</label>
                    <input
                      type="date"
                      value={endDate}
                      min={startDate}
                      onChange={(e) => {
                        setEndDate(e.target.value);
                        setGenerate(false);
                      }}
                      className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                    />
                  </div>
                </div>
              )}
              {periodPreset !== 'custom' && (
                <p className="text-sm text-slate-500">
                  Showing <span className="font-medium text-slate-700 dark:text-slate-300">{startDate}</span>
                  {' '}to{' '}
                  <span className="font-medium text-slate-700 dark:text-slate-300">{endDate}</span>
                  {startDate === endDate && ' (single day, inclusive)'}
                </p>
              )}
              {!dateRangeValid && (
                <p className="text-sm text-red-600">End date must be on or after the start date.</p>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={!dateRangeValid}
              className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors inline-flex items-center gap-2 disabled:opacity-50"
            >
              {(activeQuery?.isLoading || periodTablesQ.isLoading) && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Generate report
            </button>
            {generate && activeQuery?.data?.success && (
              <>
                <button
                  type="button"
                  onClick={() => handleExport('pdf')}
                  disabled={!!exporting}
                  className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5 inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  {exporting === 'pdf' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Export PDF
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('excel')}
                  disabled={!!exporting}
                  className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5 inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  {exporting === 'excel' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4" />
                  )}
                  Export Excel
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Report Data */}
      {generate && activeReport && (
        <div className="space-y-6">
          {activeQuery?.isLoading ? (
            <TableSkeleton rows={6} cols={4} />
          ) : activeQuery?.isError ? (
            <EmptyState
              title="Failed to load report"
              description={
                ((activeQuery.error as { response?: { data?: { message?: string } } })?.response?.data?.message)
                ?? (activeQuery.error as Error)?.message
                ?? 'Something went wrong. Check that the API is running and you have access.'
              }
            />
          ) : activeQuery?.data?.success ? (
            <>
              <ReportData type={activeReport} data={activeQuery.data.data} />
              {needsDates && periodTablesQ.data?.data && (
                <PeriodTablesPanel
                  reportType={activeReport}
                  tables={periodTablesQ.data.data}
                  loading={periodTablesQ.isLoading}
                />
              )}
            </>
          ) : (
            <EmptyState
              title="No data for this period"
              description="Try widening the date range, or record income and expenses under Finance first. Reports include all recorded transactions (pending and approved)."
            />
          )}
        </div>
      )}
    </div>
  );
}

function ReportData({ type, data }: { type: ReportType; data: unknown }) {
  switch (type) {
    case 'financial-summary':
      return <FinancialSummaryView data={data as FinancialSummary} />;
    case 'income-statement':
      return <IncomeStatementView data={data as IncomeStatement} />;
    case 'contributions':
      return <ContributionsReportView data={data as ContributionsReport} />;
    case 'attendance':
      return <AttendanceReportView data={data as AttendanceReport} />;
    case 'members':
      return <MemberReportView data={data as MemberReport} />;
    case 'budget-performance':
      return <BudgetPerformanceView data={data as BudgetPerformance} />;
    default:
      return null;
  }
}

/* ─── Financial Summary ─── */
function FinancialSummaryView({ data }: { data: FinancialSummary }) {
  const hasData = data.totalIncome > 0 || data.totalExpenses > 0;
  const netBalanceTone = getNetBalanceTone(data.netBalance, { referenceAmount: data.totalIncome });
  return (
    <div className="space-y-4">
      {!hasData && (
        <p className="text-sm text-slate-500 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3">
          No transactions found between {formatDate(data.period.startDate)} and {formatDate(data.period.endDate)}.
          Widen the date range or add records under Finance → Income / Expenses.
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard label="Total Income" value={formatCurrency(data.totalIncome)} className="text-emerald-600" />
        <SummaryCard label="Total Expenses" value={formatCurrency(data.totalExpenses)} className="text-red-600" />
        <SummaryCard
          label="Net Balance"
          value={formatCurrency(data.netBalance)}
          className={netBalanceTextClass(netBalanceTone)}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h4 className="font-semibold mb-3">Income by Category</h4>
          {data.incomeCategories?.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  <th className="text-left py-2 text-xs font-medium text-slate-500 uppercase">Category</th>
                  <th className="text-right py-2 text-xs font-medium text-slate-500 uppercase">Count</th>
                  <th className="text-right py-2 text-xs font-medium text-slate-500 uppercase">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.incomeCategories.map((c) => (
                  <tr key={c.category} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-2">{c.category}</td>
                    <td className="py-2 text-right text-slate-500">{c.count}</td>
                    <td className="py-2 text-right font-medium text-emerald-600">{formatCurrency(c.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-400">No income data</p>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h4 className="font-semibold mb-3">Expenses by Category</h4>
          {data.expenseCategories?.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  <th className="text-left py-2 text-xs font-medium text-slate-500 uppercase">Category</th>
                  <th className="text-right py-2 text-xs font-medium text-slate-500 uppercase">Count</th>
                  <th className="text-right py-2 text-xs font-medium text-slate-500 uppercase">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.expenseCategories.map((c) => (
                  <tr key={c.category} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-2">{c.category}</td>
                    <td className="py-2 text-right text-slate-500">{c.count}</td>
                    <td className="py-2 text-right font-medium text-red-600">{formatCurrency(c.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-400">No expense data</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Income Statement ─── */
function IncomeStatementView({ data }: { data: IncomeStatement }) {
  const netIncomeTone = getNetBalanceTone(data.netIncome, { referenceAmount: data.totalIncome });
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
      <h4 className="font-semibold">Income Statement</h4>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[var(--border)]">
            <th className="text-left py-2 text-xs font-medium text-slate-500 uppercase">Item</th>
            <th className="text-right py-2 text-xs font-medium text-slate-500 uppercase">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan={2} className="py-2 font-semibold text-emerald-600">Revenue</td>
          </tr>
          {data.incomeItems?.map((item) => (
            <tr key={item.category} className="border-b border-[var(--border)]">
              <td className="py-2 pl-4">{item.category}</td>
              <td className="py-2 text-right">{formatCurrency(item.amount)}</td>
            </tr>
          ))}
          <tr className="border-b border-[var(--border)] font-semibold">
            <td className="py-2">Total Income</td>
            <td className="py-2 text-right text-emerald-600">{formatCurrency(data.totalIncome)}</td>
          </tr>
          <tr>
            <td colSpan={2} className="py-2 font-semibold text-red-600 pt-4">Expenses</td>
          </tr>
          {data.expenseItems?.map((item) => (
            <tr key={item.category} className="border-b border-[var(--border)]">
              <td className="py-2 pl-4">{item.category}</td>
              <td className="py-2 text-right">{formatCurrency(item.amount)}</td>
            </tr>
          ))}
          <tr className="border-b border-[var(--border)] font-semibold">
            <td className="py-2">Total Expenses</td>
            <td className="py-2 text-right text-red-600">{formatCurrency(data.totalExpenses)}</td>
          </tr>
          <tr className="font-bold text-base">
            <td className="py-3">Net Income</td>
            <td className={cn('py-3 text-right', netBalanceTextClass(netIncomeTone))}>
              {formatCurrency(data.netIncome)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/* ─── Contributions Report ─── */
function ContributionsReportView({ data }: { data: ContributionsReport }) {
  return (
    <div className="space-y-4">
      {data.summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SummaryCard label="Total Paid" value={formatCurrency(data.summary.totalPaid)} className="text-emerald-600" />
          <SummaryCard label="Total Expected" value={formatCurrency(data.summary.totalExpected)} />
          <SummaryCard label="Collection Rate" value={formatPercent(data.summary.collectionRate)} className="text-blue-600" />
        </div>
      )}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Member #</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Name</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase">Paid</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase">Expected</th>
                <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Paid #</th>
                <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Pending</th>
                <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Overdue</th>
              </tr>
            </thead>
            <tbody>
              {data.items?.length ? (
                data.items.map((m) => (
                  <tr key={m.memberId} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-3 px-4 font-mono text-xs">{m.memberNumber}</td>
                    <td className="py-3 px-4 font-medium">{m.firstName} {m.lastName}</td>
                    <td className="py-3 px-4 text-right text-emerald-600">{formatCurrency(m.totalPaid)}</td>
                    <td className="py-3 px-4 text-right">{formatCurrency(m.totalExpected)}</td>
                    <td className="py-3 px-4 text-center">{m.paidCount}</td>
                    <td className="py-3 px-4 text-center text-amber-600">{m.pendingCount}</td>
                    <td className="py-3 px-4 text-center text-red-600">{m.overdueCount}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">No contribution data</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── Attendance Report ─── */
function AttendanceReportView({ data }: { data: AttendanceReport }) {
  return (
    <div className="space-y-4">
      {data.overallRate != null && (
        <SummaryCard label="Overall Attendance Rate" value={formatPercent(data.overallRate)} className="text-purple-600" />
      )}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Event</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Type</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Date</th>
                <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Present</th>
                <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Absent</th>
                <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Rate</th>
              </tr>
            </thead>
            <tbody>
              {data.items?.length ? (
                data.items.map((e) => (
                  <tr key={e.eventId} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-3 px-4 font-medium">{e.eventTitle}</td>
                    <td className="py-3 px-4">
                      <span className="rounded-full bg-blue-100 dark:bg-blue-900/30 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                        {e.eventType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{formatDate(e.eventDate)}</td>
                    <td className="py-3 px-4 text-center text-emerald-600">{e.present}</td>
                    <td className="py-3 px-4 text-center text-red-600">{e.absent}</td>
                    <td className="py-3 px-4 text-center font-semibold">{formatPercent(e.rate)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">No attendance data</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── Member Report ─── */
function MemberReportView({ data }: { data: MemberReport }) {
  const groups = data.membersByVoicePart ?? [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <SummaryCard label="Total Members" value={String(data.totalMembers ?? 0)} />
        <SummaryCard label="New This Month" value={String(data.newThisMonth ?? 0)} className="text-emerald-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <StatTable title="By Status" items={data.byStatus?.map((s) => ({ label: s.status, value: s.count }))} />
        <StatTable title="By Voice Part" items={data.byVoicePart?.map((v) => ({ label: v.voicePart, value: v.count }))} />
        <StatTable title="By Department" items={data.byDepartment?.map((d) => ({ label: d.department, value: d.count }))} />
      </div>

      {groups.length > 0 ? (
        <div className="space-y-6">
          <h3 className="font-semibold text-lg">Members by voice part</h3>
          {groups.map((group) => (
            <MemberVoicePartTable key={group.voicePart} group={group} />
          ))}
        </div>
      ) : (
        <EmptyState title="No members" description="No member records found." />
      )}
    </div>
  );
}

function MemberVoicePartTable({ group }: { group: MemberReportVoiceGroup }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
        <h4 className="font-semibold">
          {voicePartLabel(group.voicePart)}{' '}
          <span className="text-slate-500 font-normal">({group.count})</span>
        </h4>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="text-left py-2.5 px-4 text-xs font-medium text-slate-500 uppercase w-10">#</th>
              <th className="text-left py-2.5 px-4 text-xs font-medium text-slate-500 uppercase">Member #</th>
              <th className="text-left py-2.5 px-4 text-xs font-medium text-slate-500 uppercase">Name</th>
              <th className="text-left py-2.5 px-4 text-xs font-medium text-slate-500 uppercase">Status</th>
              <th className="text-left py-2.5 px-4 text-xs font-medium text-slate-500 uppercase hidden md:table-cell">Department</th>
              <th className="text-left py-2.5 px-4 text-xs font-medium text-slate-500 uppercase hidden lg:table-cell">Phone</th>
            </tr>
          </thead>
          <tbody>
            {group.members.map((m, idx) => (
              <tr key={m.memberNumber} className="border-b border-[var(--border)] last:border-0">
                <td className="py-2.5 px-4 text-slate-500">{idx + 1}</td>
                <td className="py-2.5 px-4 font-mono text-xs">{m.memberNumber}</td>
                <td className="py-2.5 px-4 font-medium">{memberFullName(m)}</td>
                <td className="py-2.5 px-4">{formatMemberStatus(m.status)}</td>
                <td className="py-2.5 px-4 hidden md:table-cell text-slate-500">{m.department ?? '—'}</td>
                <td className="py-2.5 px-4 hidden lg:table-cell text-slate-500">{m.phone ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─── Budget Performance ─── */
function BudgetPerformanceView({ data }: { data: BudgetPerformance }) {
  return (
    <div className="space-y-4">
      {data.totalAllocated != null && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SummaryCard label="Total Allocated" value={formatCurrency(data.totalAllocated)} />
          <SummaryCard label="Total Spent" value={formatCurrency(data.totalSpent)} className="text-amber-600" />
        </div>
      )}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Budget</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase">Allocated</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase">Spent</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase">Remaining</th>
                <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">% Used</th>
              </tr>
            </thead>
            <tbody>
              {data.items?.length ? (
                data.items.map((b) => (
                  <tr key={b.budgetId} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-3 px-4 font-medium">{b.name}</td>
                    <td className="py-3 px-4 text-right">{formatCurrency(b.allocated)}</td>
                    <td className="py-3 px-4 text-right text-amber-600">{formatCurrency(b.spent)}</td>
                    <td className="py-3 px-4 text-right text-emerald-600">{formatCurrency(b.remaining)}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center gap-2 justify-center">
                        <div className="w-16 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full',
                              b.percentUsed > 90 ? 'bg-red-500' : b.percentUsed > 70 ? 'bg-amber-500' : 'bg-emerald-500',
                            )}
                            style={{ width: `${Math.min(b.percentUsed, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs">{formatPercent(b.percentUsed)}</span>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">No budget data</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── Reusable helpers ─── */
function SummaryCard({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
      <p className="text-xs font-medium text-slate-500 uppercase">{label}</p>
      <p className={cn('mt-1 text-2xl font-bold', className)}>{value}</p>
    </div>
  );
}

function StatTable({ title, items }: { title: string; items?: Array<{ label: string; value: number }> }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
      <h4 className="font-semibold mb-3">{title}</h4>
      {items?.length ? (
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.label} className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">
                {item.label?.charAt(0) + item.label?.slice(1).toLowerCase().replace(/_/g, ' ')}
              </span>
              <span className="font-semibold">{item.value}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-400">No data</p>
      )}
    </div>
  );
}
