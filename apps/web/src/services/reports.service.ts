import type { ApiResponse } from '@vox/shared';
import { api } from './api';
import { toNumber } from '@/lib/financeStats';

export type DateRangeParams = {
  startDate?: string;
  endDate?: string;
};

export type FinancialSummary = {
  incomeCategories: Array<{ category: string; total: number; count: number }>;
  expenseCategories: Array<{ category: string; total: number; count: number }>;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  period: { startDate: string; endDate: string };
};

export type IncomeStatement = {
  incomeItems: Array<{ category: string; amount: number }>;
  expenseItems: Array<{ category: string; amount: number }>;
  totalIncome: number;
  totalExpenses: number;
  netIncome: number;
  period: { startDate: string; endDate: string };
};

export type ContributionReportItem = {
  memberId: string;
  memberNumber: string;
  firstName: string;
  lastName: string;
  totalPaid: number;
  totalExpected: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
};

export type ContributionsReport = {
  items: ContributionReportItem[];
  summary: { totalPaid: number; totalExpected: number; collectionRate: number };
  period: { startDate: string; endDate: string };
};

export type AttendanceReportItem = {
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventType: string;
  totalMembers: number;
  present: number;
  absent: number;
  rate: number;
};

export type AttendanceReport = {
  items: AttendanceReportItem[];
  overallRate: number;
  period: { startDate: string; endDate: string };
};

export type MemberReportListItem = {
  memberNumber: string;
  firstName: string;
  lastName: string;
  voicePart: string;
  status: string;
  phone: string | null;
  email: string | null;
  department: string | null;
};

export type MemberReportVoiceGroup = {
  voicePart: string;
  count: number;
  members: MemberReportListItem[];
};

export type MemberReport = {
  byStatus: Array<{ status: string; count: number }>;
  byVoicePart: Array<{ voicePart: string; count: number }>;
  byDepartment: Array<{ department: string; count: number }>;
  totalMembers: number;
  newThisMonth: number;
  membersByVoicePart: MemberReportVoiceGroup[];
  allMembers: MemberReportListItem[];
};

export type BudgetPerformance = {
  items: Array<{
    budgetId: string;
    name: string;
    allocated: number;
    spent: number;
    remaining: number;
    percentUsed: number;
  }>;
  totalAllocated: number;
  totalSpent: number;
  period: { startDate: string; endDate: string };
};

function normalizeFinancialSummary(raw: Record<string, unknown>): FinancialSummary {
  const income = raw.income as { items?: Array<{ categoryName: string; total: unknown; transactionCount?: number }>; total?: unknown } | undefined;
  const expenses = raw.expenses as { items?: Array<{ categoryName: string; total: unknown; transactionCount?: number }>; total?: unknown } | undefined;
  return {
    period: raw.period as FinancialSummary['period'],
    totalIncome: toNumber(income?.total),
    totalExpenses: toNumber(expenses?.total),
    netBalance: toNumber(raw.netIncome),
    incomeCategories: (income?.items ?? []).map((i) => ({
      category: i.categoryName,
      total: toNumber(i.total),
      count: i.transactionCount ?? 0,
    })),
    expenseCategories: (expenses?.items ?? []).map((i) => ({
      category: i.categoryName,
      total: toNumber(i.total),
      count: i.transactionCount ?? 0,
    })),
  };
}

function normalizeIncomeStatement(raw: Record<string, unknown>): IncomeStatement {
  const income = raw.income as { items?: Array<{ categoryName: string; total: unknown }>; total?: unknown } | undefined;
  const expenses = raw.expenses as { items?: Array<{ categoryName: string; total: unknown }>; total?: unknown } | undefined;
  return {
    period: raw.period as IncomeStatement['period'],
    totalIncome: toNumber(income?.total),
    totalExpenses: toNumber(expenses?.total),
    netIncome: toNumber(raw.netIncome),
    incomeItems: (income?.items ?? []).map((i) => ({ category: i.categoryName, amount: toNumber(i.total) })),
    expenseItems: (expenses?.items ?? []).map((i) => ({ category: i.categoryName, amount: toNumber(i.total) })),
  };
}

function normalizeContributionsReport(raw: Record<string, unknown>): ContributionsReport {
  const summary = raw.summary as { totalDue?: unknown; totalPaid?: unknown; collectionRate?: unknown } | undefined;
  const memberBreakdown = (raw.memberBreakdown ?? []) as Array<{
    member: { id: string; memberNumber: string; firstName: string; lastName: string };
    paid: unknown;
    total: unknown;
    paidCount?: number;
    pendingCount?: number;
    overdueCount?: number;
  }>;

  return {
    period: raw.period as ContributionsReport['period'],
    summary: {
      totalPaid: toNumber(summary?.totalPaid),
      totalExpected: toNumber(summary?.totalDue),
      collectionRate: toNumber(summary?.collectionRate),
    },
    items: memberBreakdown.map((m) => ({
      memberId: m.member.id,
      memberNumber: m.member.memberNumber,
      firstName: m.member.firstName,
      lastName: m.member.lastName,
      totalPaid: toNumber(m.paid),
      totalExpected: toNumber(m.total),
      paidCount: m.paidCount ?? 0,
      pendingCount: m.pendingCount ?? 0,
      overdueCount: m.overdueCount ?? 0,
    })),
  };
}

function normalizeAttendanceReport(raw: Record<string, unknown>): AttendanceReport {
  const summary = raw.summary as { averageAttendanceRate?: number } | undefined;
  const eventBreakdown = (raw.eventBreakdown ?? []) as Array<{
    eventId: string;
    title: string;
    type: string;
    date: string;
    totalMembers: number;
    present: number;
    absent: number;
    attendanceRate: number;
  }>;

  return {
    period: raw.period as AttendanceReport['period'],
    overallRate: summary?.averageAttendanceRate ?? 0,
    items: eventBreakdown.map((e) => ({
      eventId: e.eventId,
      eventTitle: e.title,
      eventDate: e.date,
      eventType: e.type,
      totalMembers: e.totalMembers,
      present: e.present,
      absent: e.absent,
      rate: e.attendanceRate,
    })),
  };
}

function normalizeMemberReport(raw: Record<string, unknown>): MemberReport {
  const byDepartment = (raw.byDepartment ?? []) as Array<{ departmentName: string; count: number }>;
  const membersByVoicePart = (raw.membersByVoicePart ?? []) as MemberReportVoiceGroup[];
  const allMembers = (raw.allMembers ?? []) as MemberReportListItem[];
  return {
    totalMembers: Number(raw.totalMembers ?? 0),
    newThisMonth: Number(raw.newThisMonth ?? 0),
    byStatus: (raw.byStatus as MemberReport['byStatus']) ?? [],
    byVoicePart: (raw.byVoicePart as MemberReport['byVoicePart']) ?? [],
    byDepartment: byDepartment.map((d) => ({ department: d.departmentName, count: d.count })),
    membersByVoicePart,
    allMembers,
  };
}

function normalizeBudgetPerformance(raw: Record<string, unknown>): BudgetPerformance {
  const items = (raw.items ?? []) as Array<{
    budgetId: string;
    name: string;
    allocated: unknown;
    spent: unknown;
    remaining: unknown;
    percentUsed: unknown;
  }>;

  return {
    period: raw.period as BudgetPerformance['period'],
    totalAllocated: toNumber(raw.totalAllocated),
    totalSpent: toNumber(raw.totalSpent),
    items: items.map((b) => ({
      budgetId: b.budgetId,
      name: b.name,
      allocated: toNumber(b.allocated),
      spent: toNumber(b.spent),
      remaining: toNumber(b.remaining),
      percentUsed: toNumber(b.percentUsed),
    })),
  };
}

export async function getFinancialSummary(params: DateRangeParams) {
  const { data } = await api.get<ApiResponse<Record<string, unknown>>>('/reports/financial-summary', { params });
  return { ...data, data: normalizeFinancialSummary(data.data ?? {}) };
}

export async function getIncomeStatement(params: DateRangeParams) {
  const { data } = await api.get<ApiResponse<Record<string, unknown>>>('/reports/income-statement', { params });
  return { ...data, data: normalizeIncomeStatement(data.data ?? {}) };
}

export async function getContributionsReport(params: DateRangeParams) {
  const { data } = await api.get<ApiResponse<Record<string, unknown>>>('/reports/contributions', { params });
  return { ...data, data: normalizeContributionsReport(data.data ?? {}) };
}

export async function getAttendanceReport(params: DateRangeParams) {
  const { data } = await api.get<ApiResponse<Record<string, unknown>>>('/reports/attendance', { params });
  return { ...data, data: normalizeAttendanceReport(data.data ?? {}) };
}

export async function getMemberReport() {
  const { data } = await api.get<ApiResponse<Record<string, unknown>>>('/reports/members');
  return { ...data, data: normalizeMemberReport(data.data ?? {}) };
}

export async function getBudgetPerformance(params: DateRangeParams) {
  const { data } = await api.get<ApiResponse<Record<string, unknown>>>('/reports/budget-performance', { params });
  return { ...data, data: normalizeBudgetPerformance(data.data ?? {}) };
}

export type FinancialPeriodRow = {
  periodKey: string;
  label: string;
  income: number;
  expenses: number;
  net: number;
  transactionCount: number;
};

export type ContributionsPeriodRow = {
  periodKey: string;
  label: string;
  totalDue: number;
  totalPaid: number;
  collectionRate: number;
  contributionCount: number;
};

export type AttendancePeriodRow = {
  periodKey: string;
  label: string;
  eventCount: number;
  attendanceRate: number;
};

export type PeriodTables = {
  period: { startDate: string; endDate: string };
  financial: {
    monthly: FinancialPeriodRow[];
    quarterly: FinancialPeriodRow[];
    annual: FinancialPeriodRow[];
  };
  contributions: {
    monthly: ContributionsPeriodRow[];
    quarterly: ContributionsPeriodRow[];
    annual: ContributionsPeriodRow[];
  };
  attendance: {
    monthly: AttendancePeriodRow[];
    quarterly: AttendancePeriodRow[];
    annual: AttendancePeriodRow[];
  };
};

export async function getPeriodTables(params: DateRangeParams) {
  const { data } = await api.get<ApiResponse<PeriodTables>>('/reports/period-tables', { params });
  return data;
}
