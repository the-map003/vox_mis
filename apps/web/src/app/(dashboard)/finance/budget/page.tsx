'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, PiggyBank, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { listBudgets, createBudget, deleteBudget, type BudgetItem } from '@/services/finance.service';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { CardSkeleton } from '@/components/shared/LoadingSkeleton';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { FINANCE_MANAGE_ROLES } from '@/lib/constants';
import { useAuthStore } from '@/store/authStore';

export default function BudgetListPage() {
  const queryClient = useQueryClient();
  const userRole = useAuthStore((s) => s.user?.role);
  const canManage = !!userRole && (FINANCE_MANAGE_ROLES as readonly string[]).includes(userRole);
  const [showCreate, setShowCreate] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [fiscalYear, setFiscalYear] = useState(new Date().getFullYear());
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [notes, setNotes] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['budgets'],
    queryFn: listBudgets,
  });

  const createMutation = useMutation({
    mutationFn: createBudget,
    onSuccess: () => {
      toast.success('Budget created');
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      setShowCreate(false);
      resetForm();
    },
    onError: () => toast.error('Failed to create budget'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteBudget,
    onSuccess: () => {
      toast.success('Budget deleted');
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
    onError: () => toast.error('Failed to delete budget'),
  });

  const budgets = data?.data ?? [];

  function resetForm() {
    setName('');
    setFiscalYear(new Date().getFullYear());
    setStartDate('');
    setEndDate('');
    setTotalAmount('');
    setNotes('');
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    createMutation.mutate({
      name,
      fiscalYear,
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      totalAmount: Number(totalAmount),
      ...(notes ? { notes } : {}),
    });
  }

  function handleDeleteBudget(b: BudgetItem, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const spent = Number(b.totalSpent ?? 0);
    const message =
      spent > 0
        ? `Delete "${b.name}"? ${formatCurrency(spent)} has been recorded. Linked expenses will be kept but unlinked.`
        : `Delete "${b.name}"? This cannot be undone.`;
    if (!window.confirm(message)) return;
    deleteMutation.mutate(b.id);
  }

  function getPercentUsed(b: BudgetItem) {
    const allocated = Number(b.totalAllocated) || 0;
    const spent = Number(b.totalSpent) || 0;
    if (allocated === 0) return 0;
    return Math.round((spent / allocated) * 100);
  }

  function getProgressColor(pct: number) {
    if (pct >= 90) return 'bg-red-500';
    if (pct >= 70) return 'bg-amber-500';
    return 'bg-emerald-500';
  }

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader
        title="Budget"
        description="Manage annual budgets and track spending."
        actions={
          canManage ? (
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors"
            >
              <Plus className="h-4 w-4" />
              Create Budget
            </button>
          ) : undefined
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="h-8 w-8 text-slate-400" />}
          title="No budgets yet"
          description="Create your first budget to start tracking spending."
          action={
            canManage ? (
              <button
                onClick={() => setShowCreate(true)}
                className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)]"
              >
                Create Budget
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.map((b) => {
            const pct = getPercentUsed(b);
            return (
              <Link
                key={b.id}
                href={`/finance/budget/${b.id}`}
                className="relative rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 hover:border-[var(--accent-400)]/40 transition-colors group block"
              >
                {canManage && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteBudget(b, e)}
                    disabled={deleteMutation.isPending}
                    className="absolute top-3 right-3 z-10 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 disabled:opacity-50"
                    title="Delete budget"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <div className="flex items-start justify-between mb-3 pr-8">
                  <div>
                    <h3 className="font-semibold group-hover:text-[var(--accent-500)] transition-colors">
                      {b.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">FY {b.fiscalYear}</p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div>
                    <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Allocated</p>
                    <p className="font-mono text-sm font-medium mt-0.5">{formatCurrency(b.totalAllocated)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Spent</p>
                    <p className="font-mono text-sm font-medium mt-0.5">{formatCurrency(b.totalSpent)}</p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-500">Usage</span>
                    <span className={cn(
                      'text-xs font-semibold',
                      pct >= 90 ? 'text-red-600 dark:text-red-400' : pct >= 70 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400',
                    )}>
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all', getProgressColor(pct))}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{formatDate(b.startDate)} – {formatDate(b.endDate)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Create Budget Modal */}
      {showCreate && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setShowCreate(false)} />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[var(--card)] shadow-xl border-l border-[var(--border)] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h2 className="text-lg font-semibold">Create Budget</h2>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Budget Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Annual Budget 2026"
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Fiscal Year</label>
                  <input
                    required
                    type="number"
                    value={fiscalYear}
                    onChange={(e) => setFiscalYear(Number(e.target.value))}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Total Amount</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Start Date</label>
                  <input
                    required
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Date</label>
                  <input
                    required
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                />
              </div>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50 transition-colors"
              >
                {createMutation.isPending ? 'Creating…' : 'Create Budget'}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
