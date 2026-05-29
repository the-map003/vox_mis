'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Pencil, X, Trash2, AlertTriangle, Info } from 'lucide-react';
import { toast } from 'sonner';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  getBudget,
  getBudgetVariance,
  updateBudget,
  setBudgetStatus,
  addBudgetLine,
  updateBudgetLine,
  deleteBudgetLine,
  deleteBudget,
  listExpenseCategories,
  type BudgetItem,
  type BudgetLineItem,
} from '@/services/finance.service';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton, CardSkeleton } from '@/components/shared/LoadingSkeleton';
import { Skeleton } from '@/components/shared/LoadingSkeleton';
import { ChartContainer } from '@/components/shared/ChartContainer';
import { FinanceRowActions } from '@/components/finance/FinanceRowActions';
import { BudgetLineDetailDrawer } from '@/components/finance/BudgetLineDetailDrawer';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { FINANCE_MANAGE_ROLES } from '@/lib/constants';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import type { SystemRole } from '@vox/shared';

function getProgressColor(pct: number) {
  if (pct >= 90) return 'bg-red-500';
  if (pct >= 70) return 'bg-amber-500';
  return 'bg-emerald-500';
}

function getTextColor(pct: number) {
  if (pct >= 90) return 'text-red-600 dark:text-red-400';
  if (pct >= 70) return 'text-amber-600 dark:text-amber-400';
  return 'text-emerald-600 dark:text-emerald-400';
}

function toDateInputValue(iso: string) {
  return iso.slice(0, 10);
}

function canManageFinance(role: SystemRole | undefined) {
  return !!role && (FINANCE_MANAGE_ROLES as readonly string[]).includes(role);
}

function isBudgetEditable(status: string) {
  return status === 'DRAFT' || status === 'APPROVED' || status === 'ACTIVE';
}

export default function BudgetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const userRole = useAuthStore((s) => s.user?.role);
  const canManage = canManageFinance(userRole);

  const [showEditBudget, setShowEditBudget] = useState(false);
  const [linePanel, setLinePanel] = useState<'add' | 'edit' | null>(null);
  const [viewLine, setViewLine] = useState<BudgetLineItem | null>(null);
  const [editingLineId, setEditingLineId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [fiscalYear, setFiscalYear] = useState(new Date().getFullYear());
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [notes, setNotes] = useState('');

  const [lineCategoryId, setLineCategoryId] = useState('');
  const [lineDescription, setLineDescription] = useState('');
  const [lineAllocated, setLineAllocated] = useState('');

  const { data: budgetRes, isLoading } = useQuery({
    queryKey: ['budget', id],
    queryFn: () => getBudget(id),
    enabled: !!id,
  });

  const { data: varianceRes } = useQuery({
    queryKey: ['budget-variance', id],
    queryFn: () => getBudgetVariance(id),
    enabled: !!id,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['expense-categories'],
    queryFn: listExpenseCategories,
    enabled: canManage,
  });

  const invalidateBudget = () => {
    queryClient.invalidateQueries({ queryKey: ['budget', id] });
    queryClient.invalidateQueries({ queryKey: ['budget-variance', id] });
    queryClient.invalidateQueries({ queryKey: ['budgets'] });
  };

  const updateBudgetMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => updateBudget(id, body),
    onSuccess: () => {
      toast.success('Budget updated');
      invalidateBudget();
      setShowEditBudget(false);
    },
    onError: () => toast.error('Failed to update budget'),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => setBudgetStatus(id, status),
    onSuccess: (_, status) => {
      toast.success(`Budget marked as ${status.toLowerCase()}`);
      invalidateBudget();
    },
    onError: () => toast.error('Failed to update budget status'),
  });

  const addLineMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => addBudgetLine(id, body),
    onSuccess: () => {
      toast.success('Budget line added');
      invalidateBudget();
      closeLinePanel();
    },
    onError: () => toast.error('Failed to add budget line'),
  });

  const updateLineMutation = useMutation({
    mutationFn: ({ lineId, body }: { lineId: string; body: Record<string, unknown> }) =>
      updateBudgetLine(id, lineId, body),
    onSuccess: () => {
      toast.success('Budget line updated');
      invalidateBudget();
      closeLinePanel();
    },
    onError: () => toast.error('Failed to update budget line'),
  });

  const deleteLineMutation = useMutation({
    mutationFn: (lineId: string) => deleteBudgetLine(id, lineId),
    onSuccess: () => {
      toast.success('Budget line deleted');
      invalidateBudget();
    },
    onError: () => toast.error('Failed to delete budget line'),
  });

  const deleteBudgetMutation = useMutation({
    mutationFn: () => deleteBudget(id),
    onSuccess: () => {
      toast.success('Budget deleted');
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      router.push('/finance/budget');
    },
    onError: () => toast.error('Failed to delete budget'),
  });

  const budget = budgetRes?.data;
  const variance = varianceRes?.data;
  const categories = categoriesData?.data ?? [];

  const totalBudget = Number(budget?.totalAmount ?? 0);
  const totalAllocated = Number(budget?.totalAllocated ?? 0);
  const totalSpent = Number(budget?.totalSpent ?? 0);
  const remainingOnLines = totalAllocated - totalSpent;
  const unallocatedBudget = totalBudget - totalAllocated;
  const percentUsed = totalAllocated > 0 ? Math.round((totalSpent / totalAllocated) * 100) : 0;
  const isOverAllocated = totalAllocated > totalBudget;
  const largestLineAlloc = budget?.lines.length
    ? Math.max(...budget.lines.map((l) => Number(l.allocatedAmount)))
    : 0;
  const editable = budget ? isBudgetEditable(budget.status) : false;

  const chartData = (variance?.lines ?? []).map((line) => ({
    category: line.category,
    Allocated: Number(line.allocated),
    Spent: Number(line.spent),
  }));

  function openEditBudget(b: BudgetItem) {
    setName(b.name);
    setFiscalYear(b.fiscalYear);
    setStartDate(toDateInputValue(b.startDate));
    setEndDate(toDateInputValue(b.endDate));
    setTotalAmount(String(b.totalAmount));
    setNotes(b.notes ?? '');
    setShowEditBudget(true);
  }

  function closeLinePanel() {
    setLinePanel(null);
    setEditingLineId(null);
    setLineCategoryId('');
    setLineDescription('');
    setLineAllocated('');
  }

  function openAddLinePanel() {
    closeLinePanel();
    setLinePanel('add');
  }

  function openEditLinePanel(line: BudgetLineItem) {
    setEditingLineId(line.id);
    setLineCategoryId(line.expenseCategoryId);
    setLineDescription(line.description ?? '');
    setLineAllocated(String(line.allocatedAmount));
    setLinePanel('edit');
  }

  function handleBudgetSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateBudgetMutation.mutate({
      name,
      fiscalYear,
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      totalAmount: Number(totalAmount),
      notes: notes || undefined,
    });
  }

  function handleLineSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = {
      expenseCategoryId: lineCategoryId,
      allocatedAmount: Number(lineAllocated),
      ...(lineDescription ? { description: lineDescription } : {}),
    };
    if (linePanel === 'edit' && editingLineId) {
      updateLineMutation.mutate({ lineId: editingLineId, body });
    } else {
      addLineMutation.mutate(body);
    }
  }

  function handleDeleteLine(line: BudgetLineItem) {
    if (!window.confirm(`Delete budget line for ${line.expenseCategory.name}?`)) return;
    deleteLineMutation.mutate(line.id);
  }

  function handleDeleteBudget() {
    if (!budget) return;
    const spent = Number(budget.totalSpent ?? 0);
    const message =
      spent > 0
        ? `Delete "${budget.name}"? ${formatCurrency(spent)} has been recorded against this budget. Linked expenses will be kept but unlinked from budget lines.`
        : `Delete "${budget.name}"? This cannot be undone.`;
    if (!window.confirm(message)) return;
    deleteBudgetMutation.mutate();
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
        <TableSkeleton rows={5} cols={7} />
      </div>
    );
  }

  if (!budget) {
    return (
      <div className="max-w-7xl space-y-6">
        <Link href="/finance/budget" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
          <ArrowLeft className="h-4 w-4" /> Back to Budgets
        </Link>
        <p className="text-slate-500">Budget not found.</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl space-y-6">
      <Link href="/finance/budget" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back to Budgets
      </Link>

      <PageHeader
        title={budget.name}
        description={`Fiscal Year ${budget.fiscalYear} · ${formatDate(budget.startDate)} – ${formatDate(budget.endDate)}`}
        badge={<StatusBadge status={budget.status} />}
        actions={
          canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              {editable && (
                <button
                  type="button"
                  onClick={() => openEditBudget(budget)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  <Pencil className="h-4 w-4" /> Edit Budget
                </button>
              )}
              {budget.status === 'DRAFT' && (
                <button
                  type="button"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate('APPROVED')}
                  className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  Approve
                </button>
              )}
              {budget.status === 'APPROVED' && (
                <button
                  type="button"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate('ACTIVE')}
                  className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  Activate
                </button>
              )}
              {budget.status === 'ACTIVE' && (
                <button
                  type="button"
                  disabled={statusMutation.isPending}
                  onClick={() => {
                    if (window.confirm('Close this budget? It will become read-only.')) {
                      statusMutation.mutate('CLOSED');
                    }
                  }}
                  className="rounded-lg bg-slate-600 px-3 py-2 text-sm font-medium text-white hover:bg-slate-500 disabled:opacity-50"
                >
                  Close
                </button>
              )}
              <button
                type="button"
                disabled={deleteBudgetMutation.isPending}
                onClick={handleDeleteBudget}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/10 dark:hover:bg-red-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" /> Delete Budget
              </button>
            </div>
          ) : undefined
        }
      />

      {isOverAllocated && (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold">Lines exceed total budget</p>
            <p className="mt-1 text-amber-800/90 dark:text-amber-200/80">
              You allocated {formatCurrency(totalAllocated)} across lines, but the budget ceiling is{' '}
              {formatCurrency(totalBudget)}. You can still track spending per line — e.g. a line at{' '}
              {formatCurrency(largestLineAlloc)} will show its own Spent vs Allocated — but the overall budget is
              over-planned by {formatCurrency(totalAllocated - totalBudget)}.
            </p>
          </div>
        </div>
      )}

      <div className="flex gap-3 rounded-xl border border-blue-200/80 bg-blue-50/80 px-4 py-3 text-sm text-blue-950 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-100">
        <Info className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
        <div>
          <p className="font-semibold">How spending is tracked</p>
          <ol className="mt-1.5 list-decimal list-inside space-y-1 text-blue-900/90 dark:text-blue-100/80">
            <li>Create budget lines here (plan: Piano 1.5M, Transport 500k, etc.)</li>
            <li>Activate the budget when ready</li>
            <li>Record real payments under <strong>Finance → Expenses</strong></li>
            <li>Select the matching <strong>Budget Line</strong> on each expense</li>
            <li><strong>Spent</strong> and <strong>% Used</strong> update on this page automatically</li>
          </ol>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Budget</p>
          <p className="mt-2 text-2xl font-semibold font-mono">{formatCurrency(totalBudget)}</p>
          <p className="mt-1 text-xs text-slate-500">Annual ceiling</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Allocated</p>
          <p className={cn('mt-2 text-2xl font-semibold font-mono', isOverAllocated && 'text-amber-600 dark:text-amber-400')}>
            {formatCurrency(totalAllocated)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Sum of all lines</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Unallocated</p>
          <p className={cn(
            'mt-2 text-2xl font-semibold font-mono',
            unallocatedBudget >= 0 ? 'text-slate-700 dark:text-slate-200' : 'text-amber-600 dark:text-amber-400',
          )}>
            {formatCurrency(unallocatedBudget)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Budget not yet assigned to lines</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Spent</p>
          <p className="mt-2 text-2xl font-semibold font-mono text-orange-600 dark:text-orange-400">{formatCurrency(totalSpent)}</p>
          <p className="mt-1 text-xs text-slate-500">From linked expenses</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Remaining (on lines)</p>
          <p className={cn('mt-2 text-2xl font-semibold font-mono', remainingOnLines >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
            {formatCurrency(remainingOnLines)}
          </p>
          <p className={cn('mt-1 text-sm font-medium', getTextColor(percentUsed))}>{percentUsed}% of allocated spent</p>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h3 className="text-sm font-semibold mb-4">Allocated vs Actual by Category</h3>
          <ChartContainer className="h-56" minHeight={224}>
            {(size) => (
              <BarChart width={size.width} height={size.height} data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(value: unknown) => formatCurrency(Number(value))}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Allocated" fill="#60a5fa" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Spent" fill="#f97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ChartContainer>
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--border)]">
          <h3 className="text-sm font-semibold">Budget Lines</h3>
          {canManage && editable && (
            <button
              type="button"
              onClick={openAddLinePanel}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-400)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-300)]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Line
            </button>
          )}
        </div>
        {budget.lines.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No budget lines yet.
            {canManage && editable && ' Click "Add Line" to allocate amounts by expense category.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Category</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider hidden md:table-cell">Description</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Allocated</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Spent</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider hidden lg:table-cell">Remaining</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">% Used</th>
                  {canManage && editable && (
                    <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {budget.lines.map((line) => {
                  const alloc = Number(line.allocatedAmount);
                  const spent = Number(line.spentAmount);
                  const rem = line.remaining != null ? Number(line.remaining) : alloc - spent;
                  const pct = line.percentUsed != null
                    ? Math.round(Number(line.percentUsed))
                    : alloc > 0 ? Math.round((spent / alloc) * 100) : 0;
                  const lineOver = spent > alloc;

                  return (
                    <tr key={line.id} className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/50 dark:hover:bg-white/[.02] transition-colors">
                      <td className="py-3 px-4 font-medium">
                        {line.expenseCategory.name}
                        {lineOver && (
                          <span className="ml-2 inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-red-700 dark:bg-red-500/15 dark:text-red-400">
                            Over
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 hidden md:table-cell text-slate-500 max-w-[200px] truncate">
                        {line.description ?? '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">{formatCurrency(alloc)}</td>
                      <td className="py-3 px-4 text-right font-mono">{formatCurrency(spent)}</td>
                      <td className={cn('py-3 px-4 text-right font-mono hidden lg:table-cell', rem >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
                        {formatCurrency(rem)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className={cn('h-full rounded-full', getProgressColor(pct))}
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                          <span className={cn('text-xs font-semibold min-w-[3ch] text-right', getTextColor(pct))}>
                            {pct}%
                          </span>
                        </div>
                      </td>
                      {canManage && editable && (
                        <td className="py-3 px-4 text-right">
                          <FinanceRowActions
                            onView={() => setViewLine(line)}
                            onEdit={() => openEditLinePanel(line)}
                            onDelete={() => handleDeleteLine(line)}
                            disabled={deleteLineMutation.isPending}
                          />
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewLine && (
        <BudgetLineDetailDrawer line={viewLine} onClose={() => setViewLine(null)} />
      )}

      {showEditBudget && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setShowEditBudget(false)} />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[var(--card)] shadow-xl border-l border-[var(--border)] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h2 className="text-lg font-semibold">Edit Budget</h2>
              <button onClick={() => setShowEditBudget(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleBudgetSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Budget Name</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Fiscal Year</label>
                  <input required type="number" value={fiscalYear} onChange={(e) => setFiscalYear(Number(e.target.value))} className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Total Amount</label>
                  <input required type="number" min="1" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Start Date</label>
                  <input required type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Date</label>
                  <input required type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40" />
              </div>
              <button type="submit" disabled={updateBudgetMutation.isPending} className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50">
                {updateBudgetMutation.isPending ? 'Saving…' : 'Save Changes'}
              </button>
            </form>
          </div>
        </>
      )}

      {linePanel && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={closeLinePanel} />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[var(--card)] shadow-xl border-l border-[var(--border)] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h2 className="text-lg font-semibold">{linePanel === 'edit' ? 'Update Budget Line' : 'Add Budget Line'}</h2>
              <button onClick={closeLinePanel} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleLineSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Expense Category</label>
                <select
                  required
                  value={lineCategoryId}
                  onChange={(e) => setLineCategoryId(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Allocated Amount</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={lineAllocated}
                  onChange={(e) => setLineAllocated(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <input
                  value={lineDescription}
                  onChange={(e) => setLineDescription(e.target.value)}
                  placeholder="Optional notes for this line"
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                />
              </div>
              <button
                type="submit"
                disabled={addLineMutation.isPending || updateLineMutation.isPending}
                className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
              >
                {addLineMutation.isPending || updateLineMutation.isPending
                  ? 'Saving…'
                  : linePanel === 'edit'
                    ? 'Save Changes'
                    : 'Add Line'}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
