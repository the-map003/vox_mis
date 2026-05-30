'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Users, HandCoins, Wallet, AlertTriangle } from 'lucide-react';
import { api } from '@/services/api';
import { formatCurrency } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import {
  getNetBalanceTone,
  netBalanceKpiVariant,
  netBalanceTextClass,
  parseContributionSummary,
  toNumber,
} from '@/lib/financeStats';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { IncomeExpenseChart } from '@/components/dashboard/IncomeExpenseChart';
import { ContributionDonut } from '@/components/dashboard/ContributionDonut';
import { VoicePartChart } from '@/components/dashboard/VoicePartChart';
import { RecentTransactions } from '@/components/dashboard/RecentTransactions';
import { UpcomingEvents } from '@/components/dashboard/UpcomingEvents';
import { DashboardSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { useAuthStore } from '@/store/authStore';
import { AlertTriangle as AlertTriangleIcon } from 'lucide-react';
import {
  CONTRIBUTION_SUMMARY_ROLES,
  EVENT_AVAILABILITY_VIEW_ROLES,
  FINANCE_DASHBOARD_ROLES,
  MEMBER_STATS_ROLES,
} from '@/lib/constants';
import { MemberDashboard } from '@/components/dashboard/MemberDashboard';
import { MemberAvailabilityDashboard } from '@/components/dashboard/MemberAvailabilityDashboard';
import type { SystemRole } from '@vox/shared';

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

function roleIn<T extends readonly string[]>(role: SystemRole | undefined, allowed: T): boolean {
  return !!role && (allowed as readonly string[]).includes(role);
}

const now = new Date();
const currentMonth = now.getMonth() + 1;
const currentYear = now.getFullYear();

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const role = user?.role;

  const isMemberRole = role === 'MEMBER';
  const canViewMemberStats = roleIn(role, MEMBER_STATS_ROLES);
  const canViewFinance = roleIn(role, FINANCE_DASHBOARD_ROLES);
  const canViewContributions = roleIn(role, CONTRIBUTION_SUMMARY_ROLES);
  const canViewMemberAvailability = roleIn(role, EVENT_AVAILABILITY_VIEW_ROLES);

  const {
    data: memberStats,
    isPending: loadingMembers,
    isError: membersError,
    error: membersErrorObj,
    refetch: refetchMembers,
  } = useQuery({
    queryKey: ['members', 'stats'],
    enabled: !!user && canViewMemberStats,
    queryFn: async () => {
      const { data } = await api.get('/members/stats');
      return data.data as {
        byStatus: Array<{ status: string; _count: { _all: number } }>;
        byVoice: Array<{ voicePart: string | null; _count: { _all: number } }>;
        newThisMonth: number;
      };
    },
    retry: false,
  });

  const {
    data: contributionSummaryRaw,
    isPending: loadingContributions,
    isError: contributionsError,
    error: contributionsErrorObj,
    refetch: refetchContributions,
  } = useQuery({
    queryKey: ['contributions', 'summary', currentMonth, currentYear],
    enabled: !!user && canViewContributions,
    queryFn: async () => {
      const { data } = await api.get('/contributions/summary', {
        params: { periodMonth: currentMonth, periodYear: currentYear },
      });
      return data.data;
    },
    retry: false,
  });

  const contributionStats = parseContributionSummary(contributionSummaryRaw);

  const {
    data: transactionSummary,
    isPending: loadingFinance,
    isError: financeError,
    error: financeErrorObj,
    refetch: refetchFinance,
  } = useQuery({
    queryKey: ['transactions', 'summary'],
    enabled: !!user && canViewFinance,
    queryFn: async () => {
      const { data } = await api.get('/transactions/summary');
      return data.data as {
        totalIncome: number | string;
        totalExpenses: number | string;
        netBalance: number | string;
        monthlyData?: Array<{ month: string; income: number; expenses: number }>;
        pendingCount?: number;
      };
    },
    retry: false,
  });

  const { data: recentTx } = useQuery({
    queryKey: ['transactions', 'recent'],
    enabled: !!user && canViewFinance,
    queryFn: async () => {
      const { data } = await api.get('/transactions', { params: { page: 1, pageSize: 8 } });
      return (data.data ?? []) as Array<{ id: string; type: 'INCOME' | 'EXPENSE'; amount: string; description: string; date: string }>;
    },
    retry: false,
  });

  const { data: upcomingEvents } = useQuery({
    queryKey: ['events', 'upcoming'],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await api.get('/events', { params: { upcoming: 'true', page: 1, pageSize: 5 } });
      return (data.data ?? []) as Array<{ id: string; title: string; type: string; eventDate: string; location: string | null }>;
    },
    retry: false,
  });

  if (!hydrated || !user) return null;

  if (isMemberRole) {
    return <MemberDashboard />;
  }

  const loadingPrimary =
    (canViewMemberStats && loadingMembers) ||
    (canViewContributions && loadingContributions) ||
    (canViewFinance && loadingFinance);

  const primaryError = membersError || contributionsError || financeError;
  const primaryErrorObj = membersErrorObj ?? contributionsErrorObj ?? financeErrorObj;

  if (loadingPrimary) return <DashboardSkeleton />;

  if (primaryError) {
    const maybeAxios = primaryErrorObj as { message?: string; response?: { status?: number } };
    const status = maybeAxios?.response?.status;
    const isNetwork = status == null;

    return (
      <div className="max-w-7xl">
        <EmptyState
          icon={<AlertTriangleIcon className="h-8 w-8 text-slate-400" />}
          title={isNetwork ? 'Backend API is not reachable' : 'Unable to load dashboard data'}
          description={
            isNetwork
              ? 'Start the API server on port 5000, then refresh this page.'
              : `Request failed${status ? ` (HTTP ${status})` : ''}. Please try again.`
          }
          action={
            <button
              onClick={() => {
                if (membersError) void refetchMembers();
                if (contributionsError) void refetchContributions();
                if (financeError) void refetchFinance();
              }}
              className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-300)]"
            >
              Retry
            </button>
          }
        />
      </div>
    );
  }

  const activeMembers = memberStats?.byStatus?.find((s) => s.status === 'ACTIVE')?._count._all ?? 0;
  const netBalance = toNumber(transactionSummary?.netBalance);
  const totalIncome = toNumber(transactionSummary?.totalIncome);
  const netBalanceTone = getNetBalanceTone(netBalance, { referenceAmount: totalIncome });

  const chartData = (transactionSummary?.monthlyData ?? []).map((row) => ({
    month: row.month,
    income: toNumber(row.income),
    expenses: toNumber(row.expenses),
  }));

  return (
    <div className="max-w-7xl space-y-6">
      {canViewFinance && (transactionSummary?.pendingCount ?? 0) > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          {transactionSummary?.pendingCount} transaction(s) are still pending approval and are not included in totals or reports.
          Open Income or Expenses, view the record, and click Approve.
        </div>
      )}

      {(canViewMemberStats || canViewContributions || canViewFinance) && (
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {canViewMemberStats && (
            <KpiCard
              icon={<Users className="h-5 w-5 text-[var(--accent-500)]" />}
              label="Active Members"
              value={String(activeMembers)}
              numericValue={activeMembers}
              change={memberStats?.newThisMonth ? Math.round((memberStats.newThisMonth / Math.max(activeMembers, 1)) * 100) : 0}
              changeLabel="new this month"
            />
          )}
          {canViewContributions && (
            <>
              <KpiCard
                icon={<HandCoins className="h-5 w-5 text-[var(--accent-500)]" />}
                label="Contributions This Month"
                value={formatCurrency(contributionStats.paidAmount)}
                numericValue={contributionStats.paidAmount}
              />
              <KpiCard
                icon={<AlertTriangle className="h-5 w-5 text-[var(--accent-500)]" />}
                label="Overdue Contributions"
                value={String(contributionStats.overdueCount)}
                numericValue={contributionStats.overdueCount}
                variant={contributionStats.overdueCount > 10 ? 'red' : contributionStats.overdueCount > 0 ? 'amber' : 'default'}
              />
            </>
          )}
          {canViewFinance && (
            <KpiCard
              icon={
                <Wallet
                  className={cn(
                    'h-5 w-5',
                    netBalanceTone === 'negative'
                      ? 'text-red-500'
                      : netBalanceTone === 'warning'
                        ? 'text-amber-500'
                        : 'text-[var(--accent-500)]',
                  )}
                />
              }
              label="Net Balance"
              value={formatCurrency(netBalance)}
              variant={netBalanceKpiVariant(netBalanceTone)}
              valueClassName={netBalanceTextClass(netBalanceTone)}
            />
          )}
        </motion.div>
      )}

      {(canViewFinance || canViewContributions) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {canViewFinance && (
            chartData.length > 0 ? (
              <IncomeExpenseChart data={chartData} />
            ) : (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
                <h3 className="text-sm font-semibold mb-2">Income vs Expenses</h3>
                <p className="text-sm text-slate-500">No approved transactions yet. Record income or expenses under Finance.</p>
              </div>
            )
          )}
          {canViewContributions && (
            contributionStats.paidCount + contributionStats.pendingCount + contributionStats.overdueCount > 0 ? (
              <ContributionDonut
                paid={contributionStats.paidCount}
                pending={contributionStats.pendingCount}
                overdue={contributionStats.overdueCount}
              />
            ) : (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
                <h3 className="text-sm font-semibold mb-2">Collection Rate</h3>
                <p className="text-sm text-slate-500">No contributions for this month yet. Generate dues or record payments.</p>
              </div>
            )
          )}
        </div>
      )}

      {canViewMemberAvailability && (
        <MemberAvailabilityDashboard />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {canViewFinance && <RecentTransactions transactions={recentTx ?? []} />}
        <UpcomingEvents events={upcomingEvents ?? []} />
        {canViewMemberStats && <VoicePartChart data={memberStats?.byVoice ?? []} />}
      </div>
    </div>
  );
}
