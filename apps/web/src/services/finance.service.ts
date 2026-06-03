import type { ApiResponse } from '@vox/shared';
import { api } from './api';

// ─── Types ──────────────────────────────────────────────────────────────────────

export type ContributionItem = {
  id: string;
  memberId: string;
  contributionTypeId: string;
  amount: string | number;
  dueDate: string;
  paidDate: string | null;
  status: string;
  paymentMethod: string | null;
  receiptNumber: string | null;
  notes: string | null;
  periodMonth: number | null;
  periodYear: number | null;
  createdAt: string;
  member: { id: string; memberNumber: string; firstName: string; lastName: string };
  contributionType: { id: string; name: string; defaultAmount?: string | number };
};

export type ContributionSummary = {
  byStatus: Array<{ status: string; _count: { _all: number }; _sum: { amount: string | number | null } }>;
  byType: Array<{ contributionTypeId: string; _count: { _all: number }; _sum: { amount: string | number | null } }>;
  totals: { _sum: { amount: string | number | null }; _count: { _all: number } };
};

export type TransactionItem = {
  id: string;
  type: 'INCOME' | 'EXPENSE';
  amount: string | number;
  description: string;
  date: string;
  reference: string | null;
  isApproved: boolean;
  rejectionReason: string | null;
  recordedById: string;
  approvedById: string | null;
  approvedAt: string | null;
  incomeCategoryId: string | null;
  expenseCategoryId: string | null;
  budgetLineId: string | null;
  createdAt: string;
  incomeCategory: { id: string; name: string } | null;
  expenseCategory: { id: string; name: string } | null;
  budgetLine: { id: string; expenseCategory: { id: string; name: string } } | null;
};

export type TransactionSummary = {
  totalIncome: string | number;
  totalExpenses: string | number;
  netBalance: string | number;
};

export type BudgetItem = {
  id: string;
  name: string;
  fiscalYear: number;
  startDate: string;
  endDate: string;
  totalAmount: string | number;
  status: string;
  notes: string | null;
  createdAt: string;
  totalAllocated: string | number;
  totalSpent: string | number;
  lines: BudgetLineItem[];
};

export type BudgetLineItem = {
  id: string;
  budgetId: string;
  expenseCategoryId: string;
  description: string | null;
  allocatedAmount: string | number;
  spentAmount: string | number;
  remaining?: string | number;
  percentUsed?: string | number;
  expenseCategory: { id: string; name: string };
};

export type CategoryItem = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
};

export type ContributionTypeItem = {
  id: string;
  name: string;
  description: string | null;
  defaultAmount: string | number;
  isRecurring: boolean;
  isActive: boolean;
};

export type OverdueContributionItem = ContributionItem & {
  member: ContributionItem['member'] & {
    phone?: string | null;
    whatsappNumber?: string | null;
    email?: string | null;
  };
};

export type VarianceData = {
  budgetId: string;
  budgetName: string;
  fiscalYear: number;
  lines: Array<{
    budgetLineId: string;
    category: string;
    description: string | null;
    allocated: string | number;
    spent: string | number;
    remaining: string | number;
    variance: string | number;
    percentUsed: string | number;
  }>;
  totals: {
    allocated: string | number;
    spent: string | number;
    remaining: string | number;
    percentUsed: string | number;
  };
};

// ─── Params ─────────────────────────────────────────────────────────────────────

export type ContributionListParams = {
  page?: number;
  pageSize?: number;
  memberId?: string;
  contributionTypeId?: string;
  status?: string;
  periodMonth?: number;
  periodYear?: number;
};

export type TransactionListParams = {
  page?: number;
  pageSize?: number;
  type?: 'INCOME' | 'EXPENSE';
  dateFrom?: string;
  dateTo?: string;
  incomeCategoryId?: string;
  expenseCategoryId?: string;
  budgetLineId?: string;
  isApproved?: string;
};

export type TransactionSummaryParams = {
  dateFrom?: string;
  dateTo?: string;
};

// ─── Contributions ──────────────────────────────────────────────────────────────

export async function listContributions(params: ContributionListParams) {
  const { data } = await api.get<ApiResponse<ContributionItem[]>>('/contributions', { params });
  return data;
}

export async function getContributionSummary() {
  const { data } = await api.get<ApiResponse<ContributionSummary>>('/contributions/summary');
  return data;
}

export async function createContribution(body: Record<string, unknown>) {
  const { data } = await api.post<ApiResponse<ContributionItem>>('/contributions', body);
  return data;
}

export async function getContribution(id: string) {
  const { data } = await api.get<ApiResponse<ContributionItem>>(`/contributions/${id}`);
  return data;
}

export async function updateContribution(id: string, body: Record<string, unknown>) {
  const { data } = await api.put<ApiResponse<ContributionItem>>(`/contributions/${id}`, body);
  return data;
}

export async function deleteContribution(id: string) {
  const { data } = await api.delete<ApiResponse<ContributionItem>>(`/contributions/${id}`);
  return data;
}

export async function bulkDeleteContributions(ids: string[]) {
  const { data } = await api.delete<ApiResponse<{ count: number }>>('/contributions/bulk', { data: { ids } });
  return data;
}

export async function bulkUpdateContributionStatus(ids: string[], status: string) {
  const { data } = await api.patch<ApiResponse<{ count: number }>>('/contributions/bulk', { ids, status });
  return data;
}

export async function generateContributionsDues(body: { month: number; year: number; contributionTypeId: string }) {
  const { data } = await api.post<ApiResponse<{ created: number }>>('/contributions/generate-dues', body);
  return data;
}

export async function getOverdueContributions() {
  const { data } = await api.get<ApiResponse<OverdueContributionItem[]>>('/contributions/overdue');
  return data;
}

export async function getNextContributionReceiptNumber() {
  const { data } = await api.get<ApiResponse<{ receiptNumber: string }>>('/contributions/next-receipt-number');
  return data;
}

export async function listContributionTypes() {
  const { data } = await api.get<ApiResponse<ContributionTypeItem[]>>('/settings/contribution-types');
  return data;
}

export async function createContributionType(body: Record<string, unknown>) {
  const { data } = await api.post<ApiResponse<ContributionTypeItem>>('/settings/contribution-types', body);
  return data;
}

export async function updateContributionType(id: string, body: Record<string, unknown>) {
  const { data } = await api.put<ApiResponse<ContributionTypeItem>>(`/settings/contribution-types/${id}`, body);
  return data;
}

export async function deleteContributionType(id: string) {
  const { data } = await api.delete<
    ApiResponse<{ mode: 'deleted' | 'deactivated'; usageCount: number; item: ContributionTypeItem }>
  >(`/settings/contribution-types/${id}`);
  return data;
}

// ─── Transactions ───────────────────────────────────────────────────────────────

export async function listTransactions(params: TransactionListParams) {
  const { data } = await api.get<ApiResponse<TransactionItem[]>>('/transactions', { params });
  return data;
}

export async function getTransactionSummary(params?: TransactionSummaryParams) {
  const { data } = await api.get<ApiResponse<TransactionSummary>>('/transactions/summary', { params });
  return data;
}

export async function getNextTransactionReference(type: 'INCOME' | 'EXPENSE') {
  const { data } = await api.get<ApiResponse<{ reference: string; type: string }>>('/transactions/next-reference', {
    params: { type },
  });
  return data;
}

export async function createTransaction(body: Record<string, unknown>) {
  const { data } = await api.post<ApiResponse<TransactionItem>>('/transactions', body);
  return data;
}

export async function getTransaction(id: string) {
  const { data } = await api.get<ApiResponse<TransactionItem>>(`/transactions/${id}`);
  return data;
}

export async function updateTransaction(id: string, body: Record<string, unknown>) {
  const { data } = await api.put<ApiResponse<TransactionItem>>(`/transactions/${id}`, body);
  return data;
}

export async function deleteTransaction(id: string) {
  const { data } = await api.delete<ApiResponse<TransactionItem>>(`/transactions/${id}`);
  return data;
}

export async function bulkDeleteTransactions(ids: string[]) {
  const { data } = await api.delete<ApiResponse<{ count: number }>>('/transactions/bulk', { data: { ids } });
  return data;
}

export async function approveTransaction(id: string) {
  const { data } = await api.patch<ApiResponse<TransactionItem>>(`/transactions/${id}/approve`);
  return data;
}

export async function rejectTransaction(id: string, rejectionReason: string) {
  const { data } = await api.patch<ApiResponse<TransactionItem>>(`/transactions/${id}/reject`, { rejectionReason });
  return data;
}

// ─── Budgets ────────────────────────────────────────────────────────────────────

export async function listBudgets() {
  const { data } = await api.get<ApiResponse<BudgetItem[]>>('/budgets');
  return data;
}

export async function getBudget(id: string) {
  const { data } = await api.get<ApiResponse<BudgetItem>>(`/budgets/${id}`);
  return data;
}

export async function getBudgetVariance(id: string) {
  const { data } = await api.get<ApiResponse<VarianceData>>(`/budgets/${id}/variance`);
  return data;
}

export async function createBudget(body: Record<string, unknown>) {
  const { data } = await api.post<ApiResponse<BudgetItem>>('/budgets', body);
  return data;
}

export async function updateBudget(id: string, body: Record<string, unknown>) {
  const { data } = await api.put<ApiResponse<BudgetItem>>(`/budgets/${id}`, body);
  return data;
}

export async function setBudgetStatus(id: string, status: string) {
  const { data } = await api.patch<ApiResponse<BudgetItem>>(`/budgets/${id}/status`, { status });
  return data;
}

export async function addBudgetLine(budgetId: string, body: Record<string, unknown>) {
  const { data } = await api.post<ApiResponse<BudgetLineItem>>(`/budgets/${budgetId}/lines`, body);
  return data;
}

export async function updateBudgetLine(budgetId: string, lineId: string, body: Record<string, unknown>) {
  const { data } = await api.put<ApiResponse<BudgetLineItem>>(`/budgets/${budgetId}/lines/${lineId}`, body);
  return data;
}

export async function deleteBudgetLine(budgetId: string, lineId: string) {
  const { data } = await api.delete<ApiResponse<BudgetLineItem>>(`/budgets/${budgetId}/lines/${lineId}`);
  return data;
}

export async function deleteBudget(id: string) {
  const { data } = await api.delete<ApiResponse<BudgetItem>>(`/budgets/${id}`);
  return data;
}

export async function getActiveBudget() {
  const { data } = await api.get<ApiResponse<BudgetItem>>('/budgets/active');
  return data;
}

// ─── Categories ─────────────────────────────────────────────────────────────────

export async function listIncomeCategories() {
  const { data } = await api.get<ApiResponse<CategoryItem[]>>('/transactions/income-categories');
  return data;
}

export async function listExpenseCategories() {
  const { data } = await api.get<ApiResponse<CategoryItem[]>>('/transactions/expense-categories');
  return data;
}

export async function createIncomeCategory(body: { name: string; description?: string }) {
  const { data } = await api.post<ApiResponse<CategoryItem>>('/transactions/income-categories', body);
  return data;
}

export async function updateIncomeCategory(id: string, body: Record<string, unknown>) {
  const { data } = await api.put<ApiResponse<CategoryItem>>(`/transactions/income-categories/${id}`, body);
  return data;
}

export async function deleteIncomeCategory(id: string) {
  const { data } = await api.delete<
    ApiResponse<{ mode: 'deleted' | 'deactivated'; usageCount: number }>
  >(`/transactions/income-categories/${id}`);
  return data;
}

export async function bulkDeleteIncomeCategories(ids: string[]) {
  const { data } = await api.delete<
    ApiResponse<{ deleted: number; deactivated: number; notFound: number }>
  >('/transactions/income-categories/bulk', { data: { ids } });
  return data;
}

export async function createExpenseCategory(body: { name: string; description?: string }) {
  const { data } = await api.post<ApiResponse<CategoryItem>>('/transactions/expense-categories', body);
  return data;
}

export async function updateExpenseCategory(id: string, body: Record<string, unknown>) {
  const { data } = await api.put<ApiResponse<CategoryItem>>(`/transactions/expense-categories/${id}`, body);
  return data;
}

export async function deleteExpenseCategory(id: string) {
  const { data } = await api.delete<
    ApiResponse<{ mode: 'deleted' | 'deactivated'; usageCount: number }>
  >(`/transactions/expense-categories/${id}`);
  return data;
}

export async function bulkDeleteExpenseCategories(ids: string[]) {
  const { data } = await api.delete<
    ApiResponse<{ deleted: number; deactivated: number; notFound: number }>
  >('/transactions/expense-categories/bulk', { data: { ids } });
  return data;
}
