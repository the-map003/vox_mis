import type { ApiResponse } from '@vox/shared';
import { api } from './api';

export type DashboardStats = {
  activeMembers: number;
  contributionsThisMonth: number;
  netBalance: number;
  overdueCount: number;
  memberChange: number;
  contributionChange: number;
  balanceChange: number;
};

export type MonthlyFinance = {
  month: string;
  income: number;
  expenses: number;
};

export async function getDashboardStats() {
  const [memberStats, contributionSummary, transactionSummary] = await Promise.all([
    api.get<ApiResponse<{ byStatus: Array<{ status: string; _count: { _all: number } }>; byVoice: Array<{ voicePart: string | null; _count: { _all: number } }>; newThisMonth: number }>>('/members/stats'),
    api.get('/contributions/summary').catch(() => ({ data: { data: null } })),
    api.get('/transactions/summary').catch(() => ({ data: { data: null } })),
  ]);

  const ms = memberStats.data.data;
  const activeMembers = ms?.byStatus?.find((s: { status: string }) => s.status === 'ACTIVE')?._count._all ?? 0;

  return {
    memberStats: ms,
    activeMembers,
  };
}

export async function getRecentTransactions() {
  const { data } = await api.get<ApiResponse<unknown[]>>('/transactions', {
    params: { page: 1, pageSize: 8 },
  });
  return data;
}

export async function getUpcomingEvents() {
  const { data } = await api.get<ApiResponse<unknown[]>>('/events', {
    params: { upcoming: 'true', page: 1, pageSize: 5 },
  });
  return data;
}
