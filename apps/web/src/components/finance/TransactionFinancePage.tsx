'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, X, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  listTransactions,
  getTransactionSummary,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  bulkDeleteTransactions,
  approveTransaction,
  rejectTransaction,
  getActiveBudget,
  listIncomeCategories,
  listExpenseCategories,
  getNextTransactionReference,
  type TransactionItem,
  type CategoryItem,
  type BudgetLineItem,
} from '@/services/finance.service';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton, CardSkeleton } from '@/components/shared/LoadingSkeleton';
import { FinanceRowActions } from '@/components/finance/FinanceRowActions';
import { BulkSelectionBar } from '@/components/finance/BulkSelectionBar';
import { DetailDrawer } from '@/components/finance/DetailDrawer';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { FINANCE_MANAGE_ROLES } from '@/lib/constants';
import { useAuthStore } from '@/store/authStore';

type TransactionFinancePageProps = {
  type: 'INCOME' | 'EXPENSE';
};

function toDateInputValue(iso: string) {
  return iso.slice(0, 10);
}

function categoryName(t: TransactionItem) {
  return t.type === 'INCOME' ? t.incomeCategory?.name : t.expenseCategory?.name;
}

export function TransactionFinancePage({ type }: TransactionFinancePageProps) {
  const isIncome = type === 'INCOME';
  const queryClient = useQueryClient();
  const userRole = useAuthStore((s) => s.user?.role);
  const canManage = !!userRole && (FINANCE_MANAGE_ROLES as readonly string[]).includes(userRole);
  const queryKey = isIncome ? 'transactions-income' : 'transactions-expense';
  const summaryKey = isIncome ? 'transaction-summary-income' : 'transaction-summary-expense';

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [panelMode, setPanelMode] = useState<'add' | 'edit' | null>(null);
  const [viewItem, setViewItem] = useState<TransactionItem | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formAmount, setFormAmount] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formReference, setFormReference] = useState('');
  const [formBudgetLineId, setFormBudgetLineId] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: [queryKey, { page, pageSize, dateFrom, dateTo, categoryId }],
    queryFn: () =>
      listTransactions({
        page,
        pageSize,
        type,
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
        ...(categoryId
          ? isIncome
            ? { incomeCategoryId: categoryId }
            : { expenseCategoryId: categoryId }
          : {}),
      }),
  });

  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: [summaryKey, { dateFrom, dateTo }],
    queryFn: () =>
      getTransactionSummary({
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      }),
  });

  const { data: categoriesData } = useQuery({
    queryKey: [isIncome ? 'income-categories' : 'expense-categories'],
    queryFn: isIncome ? listIncomeCategories : listExpenseCategories,
  });

  const { data: activeBudgetData } = useQuery({
    queryKey: ['budgets', 'active'],
    queryFn: getActiveBudget,
    enabled: !isIncome && canManage,
    retry: false,
  });

  const budgetLines: BudgetLineItem[] = activeBudgetData?.data?.lines ?? [];

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: [queryKey] });
    queryClient.invalidateQueries({ queryKey: [summaryKey] });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
  };

  const createMutation = useMutation({
    mutationFn: createTransaction,
    onSuccess: () => {
      toast.success(`${isIncome ? 'Income' : 'Expense'} recorded successfully`);
      invalidateAll();
      closePanel();
    },
    onError: () => toast.error(`Failed to record ${isIncome ? 'income' : 'expense'}`),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => updateTransaction(id, body),
    onSuccess: () => {
      toast.success('Transaction updated');
      invalidateAll();
      closePanel();
    },
    onError: () => toast.error('Failed to update transaction'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTransaction,
    onSuccess: () => {
      toast.success('Transaction deleted');
      invalidateAll();
    },
    onError: () => toast.error('Failed to delete transaction'),
  });

  const approveMutation = useMutation({
    mutationFn: approveTransaction,
    onSuccess: () => {
      toast.success('Transaction approved');
      invalidateAll();
      setViewItem(null);
    },
    onError: () => toast.error('Failed to approve transaction'),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectTransaction(id, reason),
    onSuccess: () => {
      toast.success('Transaction rejected');
      invalidateAll();
      setViewItem(null);
    },
    onError: () => toast.error('Failed to reject transaction'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: bulkDeleteTransactions,
    onSuccess: (res) => {
      toast.success(`Deleted ${res.data?.count ?? selectedIds.length} transaction(s)`);
      setSelectedIds([]);
      invalidateAll();
    },
    onError: () => toast.error('Failed to delete selected transactions'),
  });

  const transactions = data?.data ?? [];
  const pagination = data?.pagination;
  const categories = categoriesData?.data ?? [];
  const hasFilters = dateFrom || dateTo || categoryId;
  const pageIds = transactions.map((t) => t.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const totalAmount = isIncome
    ? Number(summaryData?.data?.totalIncome ?? 0)
    : Number(summaryData?.data?.totalExpenses ?? 0);
  const totalCount = pagination?.totalItems ?? 0;

  function resetForm() {
    setFormAmount('');
    setFormDescription('');
    setFormDate('');
    setFormCategoryId('');
    setFormReference('');
    setFormBudgetLineId('');
  }

  function closePanel() {
    setPanelMode(null);
    setEditingId(null);
    resetForm();
  }

  async function openAddPanel() {
    resetForm();
    setEditingId(null);
    setPanelMode('add');
    try {
      const res = await getNextTransactionReference(type);
      if (res.data?.reference) setFormReference(res.data.reference);
    } catch {
      /* server will assign on save */
    }
  }

  function openEditPanel(item: TransactionItem) {
    setEditingId(item.id);
    setFormAmount(String(item.amount));
    setFormDescription(item.description);
    setFormDate(toDateInputValue(item.date));
    setFormCategoryId(
      isIncome ? item.incomeCategoryId ?? '' : item.expenseCategoryId ?? '',
    );
    setFormReference(item.reference ?? '');
    setFormBudgetLineId(item.budgetLineId ?? '');
    setPanelMode('edit');
  }

  function resetFilters() {
    setDateFrom('');
    setDateTo('');
    setCategoryId('');
    setPage(1);
  }

  function toggleAllPage() {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...pageIds])]);
    }
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleReject(item: TransactionItem) {
    const reason = window.prompt('Reason for rejection:');
    if (!reason?.trim()) return;
    rejectMutation.mutate({ id: item.id, reason: reason.trim() });
  }

  function handleDelete(item: TransactionItem) {
    if (!window.confirm(`Delete this ${isIncome ? 'income' : 'expense'} transaction?`)) return;
    deleteMutation.mutate(item.id);
  }

  function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected transaction(s)? This cannot be undone.`)) return;
    bulkDeleteMutation.mutate(selectedIds);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = {
      type,
      amount: Number(formAmount),
      description: formDescription,
      date: new Date(formDate).toISOString(),
      ...(formReference ? { reference: formReference } : {}),
    };
    if (isIncome) {
      if (formCategoryId) payload.incomeCategoryId = formCategoryId;
    } else {
      if (formCategoryId) payload.expenseCategoryId = formCategoryId;
      if (formBudgetLineId) payload.budgetLineId = formBudgetLineId;
    }

    if (panelMode === 'edit' && editingId) {
      updateMutation.mutate({ id: editingId, body: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  const Icon = isIncome ? ArrowUpRight : ArrowDownRight;
  const title = isIncome ? 'Income' : 'Expenses';
  const addLabel = isIncome ? 'Add Income' : 'Add Expense';
  const amountClass = isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';
  const summaryLabel = isIncome ? 'Total Income' : 'Total Expenses';

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader
        title={title}
        description={`Track all ${title.toLowerCase()} transactions.`}
        badge={
          pagination ? (
            <span className="rounded-full bg-[var(--accent-400)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-500)]">
              {pagination.totalItems}
            </span>
          ) : undefined
        }
        actions={
          canManage ? (
            <button
              onClick={openAddPanel}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors"
            >
              <Plus className="h-4 w-4" />
              {addLabel}
            </button>
          ) : undefined
        }
      />

      {summaryLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{summaryLabel}</p>
            <p className={cn('mt-2 text-2xl font-semibold font-mono', amountClass)}>
              {formatCurrency(totalAmount)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Transaction Count</p>
            <p className="mt-2 text-2xl font-semibold">{totalCount}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}
          className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
        >
          <option value="">All Categories</option>
          {categories.map((c: CategoryItem) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {hasFilters && (
          <button onClick={resetFilters} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
            <X className="h-3 w-3" /> Reset
          </button>
        )}
      </div>

      {canManage && (
        <BulkSelectionBar
          selectedCount={selectedIds.length}
          onClear={() => setSelectedIds([])}
          onDelete={handleBulkDelete}
          deleting={bulkDeleteMutation.isPending}
        />
      )}

      {isLoading ? (
        <TableSkeleton rows={pageSize} cols={8} />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={<Icon className="h-8 w-8 text-slate-400" />}
          title={`No ${title.toLowerCase()} transactions`}
          description={hasFilters ? 'Try adjusting your filters.' : `Record your first ${title.toLowerCase()} transaction.`}
          action={
            !hasFilters && canManage ? (
              <button
                onClick={openAddPanel}
                className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)]"
              >
                {addLabel}
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                  {canManage && (
                    <th className="py-3 px-4 w-10">
                      <input
                        type="checkbox"
                        checked={allPageSelected}
                        onChange={toggleAllPage}
                        className="rounded border-slate-300"
                        aria-label="Select all on page"
                      />
                    </th>
                  )}
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Reference</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider hidden md:table-cell">Category</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Description</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Amount</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider hidden lg:table-cell">Date</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                  {canManage && (
                    <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id} className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/50 dark:hover:bg-white/[.02] transition-colors">
                    {canManage && (
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(t.id)}
                          onChange={() => toggleRow(t.id)}
                          className="rounded border-slate-300"
                          aria-label={`Select transaction ${t.reference ?? t.id}`}
                        />
                      </td>
                    )}
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-400">
                      {t.reference ?? '—'}
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell text-slate-600 dark:text-slate-400">
                      {categoryName(t) ?? '—'}
                    </td>
                    <td className="py-3 px-4 max-w-[200px] truncate">{t.description}</td>
                    <td className={cn('py-3 px-4 text-right font-mono font-medium', amountClass)}>
                      {formatCurrency(t.amount)}
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell text-slate-500">{formatDate(t.date)}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={t.isApproved ? 'APPROVED' : 'PENDING'} />
                    </td>
                    {canManage && (
                      <td className="py-3 px-4 text-right">
                        <FinanceRowActions
                          onView={() => setViewItem(t)}
                          onEdit={() => openEditPanel(t)}
                          onDelete={() => handleDelete(t)}
                          disabled={deleteMutation.isPending}
                        />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">
                  Showing {(pagination.page - 1) * pagination.pageSize + 1}–{Math.min(pagination.page * pagination.pageSize, pagination.totalItems)} of {pagination.totalItems}
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  className="rounded border border-[var(--border)] bg-transparent px-2 py-1 text-xs outline-none"
                >
                  {[10, 25, 50].map((n) => (
                    <option key={n} value={n}>{n} / page</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-1">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className={cn('rounded px-3 py-1 text-xs border border-[var(--border)]', page <= 1 ? 'opacity-40' : 'hover:bg-slate-100 dark:hover:bg-white/5')}
                >
                  Prev
                </button>
                <button
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage(page + 1)}
                  className={cn('rounded px-3 py-1 text-xs border border-[var(--border)]', page >= pagination.totalPages ? 'opacity-40' : 'hover:bg-slate-100 dark:hover:bg-white/5')}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {viewItem && (
        <DetailDrawer
          title={`${isIncome ? 'Income' : 'Expense'} Details`}
          onClose={() => setViewItem(null)}
          fields={[
            { label: 'Reference', value: viewItem.reference ?? '—' },
            { label: 'Category', value: categoryName(viewItem) ?? '—' },
            ...(!isIncome && viewItem.budgetLine
              ? [{ label: 'Budget Line', value: viewItem.budgetLine.expenseCategory?.name ?? '—' }]
              : []),
            { label: 'Description', value: viewItem.description },
            { label: 'Amount', value: formatCurrency(viewItem.amount) },
            { label: 'Date', value: formatDate(viewItem.date) },
            { label: 'Status', value: viewItem.isApproved ? 'Approved' : 'Pending' },
            ...(viewItem.rejectionReason
              ? [{ label: 'Rejection Reason', value: viewItem.rejectionReason }]
              : []),
            { label: 'Created', value: formatDate(viewItem.createdAt) },
          ]}
          footer={
            canManage && !viewItem.isApproved ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => approveMutation.mutate(viewItem.id)}
                  disabled={approveMutation.isPending || rejectMutation.isPending}
                  className="flex-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleReject(viewItem)}
                  disabled={approveMutation.isPending || rejectMutation.isPending}
                  className="flex-1 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            ) : undefined
          }
        />
      )}

      {panelMode && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={closePanel} />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[var(--card)] shadow-xl border-l border-[var(--border)] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h2 className="text-lg font-semibold">
                {panelMode === 'edit' ? `Update ${title}` : addLabel}
              </h2>
              <button onClick={closePanel} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Amount</label>
                <input
                  required
                  type="number"
                  min="1"
                  step="any"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <input
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input
                  required
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select
                  value={formCategoryId}
                  onChange={(e) => setFormCategoryId(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                >
                  <option value="">Select category</option>
                  {categories.map((c: CategoryItem) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              {!isIncome && budgetLines.length > 0 && (
                <div>
                  <label className="block text-sm font-medium mb-1">Budget Line (optional)</label>
                  <select
                    value={formBudgetLineId}
                    onChange={(e) => setFormBudgetLineId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  >
                    <option value="">No budget line</option>
                    {budgetLines.map((line) => (
                      <option key={line.id} value={line.id}>
                        {line.expenseCategory?.name ?? line.description ?? line.id}
                        {' — '}
                        {formatCurrency(line.allocatedAmount)} allocated
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Reference</label>
                <input
                  value={formReference}
                  onChange={(e) => setFormReference(e.target.value)}
                  placeholder={isIncome ? 'INC-00001' : 'EXP-00001'}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                />
                {panelMode === 'add' && (
                  <p className="mt-1 text-xs text-slate-500">
                    Auto-filled ({isIncome ? 'INC' : 'EXP'}-#####). Edit before saving or leave blank to assign on save.
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50 transition-colors"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? 'Saving…'
                  : panelMode === 'edit'
                    ? 'Save Changes'
                    : addLabel}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
