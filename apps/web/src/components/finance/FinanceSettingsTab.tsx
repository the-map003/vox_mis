'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  listContributionTypes,
  createContributionType,
  updateContributionType,
  deleteContributionType,
  listIncomeCategories,
  createIncomeCategory,
  updateIncomeCategory,
  deleteIncomeCategory,
  bulkDeleteIncomeCategories,
  listExpenseCategories,
  createExpenseCategory,
  updateExpenseCategory,
  deleteExpenseCategory,
  bulkDeleteExpenseCategories,
  type ContributionTypeItem,
  type CategoryItem,
} from '@/services/finance.service';
import { getApiErrorMessage } from '@/lib/apiErrors';
import { BulkSelectionBar } from '@/components/finance/BulkSelectionBar';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton } from '@/components/shared/LoadingSkeleton';
import { formatCurrency } from '@/lib/formatters';
import { cn } from '@/lib/utils';

const SUB_TABS = [
  { key: 'contribution-types', label: 'Contribution Types' },
  { key: 'income-categories', label: 'Income Categories' },
  { key: 'expense-categories', label: 'Expense Categories' },
] as const;

type SubTab = (typeof SUB_TABS)[number]['key'];

const inputCls =
  'w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40';

export function FinanceSettingsTab() {
  const [subTab, setSubTab] = useState<SubTab>('contribution-types');

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b border-[var(--border)] overflow-x-auto">
        {SUB_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSubTab(t.key)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
              subTab === t.key
                ? 'border-[var(--accent-400)] text-[var(--accent-500)]'
                : 'border-transparent text-slate-500 hover:text-slate-700',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'contribution-types' && <ContributionTypesPanel />}
      {subTab === 'income-categories' && <CategoryPanel kind="income" />}
      {subTab === 'expense-categories' && <CategoryPanel kind="expense" />}
    </div>
  );
}

function ContributionTypesPanel() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<ContributionTypeItem | null>(null);
  const [showForm, setShowForm] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['contribution-types'],
    queryFn: listContributionTypes,
  });

  const createMut = useMutation({
    mutationFn: createContributionType,
    onSuccess: () => {
      toast.success('Contribution type created');
      queryClient.invalidateQueries({ queryKey: ['contribution-types'] });
      setShowForm(false);
      setEditing(null);
    },
    onError: () => toast.error('Failed to create contribution type'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => updateContributionType(id, body),
    onSuccess: () => {
      toast.success('Contribution type updated');
      queryClient.invalidateQueries({ queryKey: ['contribution-types'] });
      setShowForm(false);
      setEditing(null);
    },
    onError: () => toast.error('Failed to update contribution type'),
  });

  const deleteMut = useMutation({
    mutationFn: deleteContributionType,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['contribution-types'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to delete contribution type')),
  });

  function handleDelete(item: ContributionTypeItem) {
    if (
      !window.confirm(
        `Delete "${item.name}"?\n\nIf contributions already use this type, it will be deactivated instead of removed.`,
      )
    ) {
      return;
    }
    deleteMut.mutate(item.id);
  }

  const types = data?.data ?? [];

  if (isLoading) return <TableSkeleton rows={4} cols={5} />;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)]"
        >
          <Plus className="h-4 w-4" /> Add Type
        </button>
      </div>

      {types.length === 0 ? (
        <EmptyState title="No contribution types" description="Add Monthly Dues, Uniform Levy, Event Levy, etc." />
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Name</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase">Default Amount</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase hidden md:table-cell">Recurring</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Status</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {types.map((t) => (
                <tr key={t.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="py-3 px-4 font-medium">{t.name}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatCurrency(t.defaultAmount)}</td>
                  <td className="py-3 px-4 hidden md:table-cell">{t.isRecurring ? 'Yes' : 'No'}</td>
                  <td className="py-3 px-4">{t.isActive ? 'Active' : 'Inactive'}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1 justify-end">
                      <button
                        type="button"
                        onClick={() => { setEditing(t); setShowForm(true); }}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs hover:bg-slate-100 dark:hover:bg-white/5"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(t)}
                        disabled={deleteMut.isPending}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <ContributionTypeForm
          initial={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSubmit={(body) => {
            if (editing) updateMut.mutate({ id: editing.id, body });
            else createMut.mutate(body);
          }}
          saving={createMut.isPending || updateMut.isPending}
        />
      )}
    </div>
  );
}

function ContributionTypeForm({
  initial,
  onClose,
  onSubmit,
  saving,
}: {
  initial: ContributionTypeItem | null;
  onClose: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
  saving: boolean;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [defaultAmount, setDefaultAmount] = useState(initial ? String(initial.defaultAmount) : '');
  const [isRecurring, setIsRecurring] = useState(initial?.isRecurring ?? true);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{initial ? 'Edit Contribution Type' : 'Add Contribution Type'}</h2>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              name,
              defaultAmount: Number(defaultAmount),
              isRecurring,
              isActive,
              ...(description ? { description } : {}),
            });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Monthly Dues" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Default Amount</label>
            <input required type="number" min="1" value={defaultAmount} onChange={(e) => setDefaultAmount(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} className="rounded" />
            Recurring (e.g. monthly dues)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="rounded" />
            Active
          </label>
          <button type="submit" disabled={saving} className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50">
            {saving ? 'Saving…' : initial ? 'Save Changes' : 'Create Type'}
          </button>
        </form>
      </div>
    </div>
  );
}

function CategoryPanel({ kind }: { kind: 'income' | 'expense' }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const queryKey = kind === 'income' ? 'income-categories' : 'expense-categories';
  const kindLabel = kind === 'income' ? 'income' : 'expense';

  const { data, isLoading } = useQuery({
    queryKey: [queryKey],
    queryFn: kind === 'income' ? listIncomeCategories : listExpenseCategories,
  });

  const createMut = useMutation({
    mutationFn: kind === 'income' ? createIncomeCategory : createExpenseCategory,
    onSuccess: () => {
      toast.success('Category created');
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      setShowForm(false);
      setEditing(null);
    },
    onError: () => toast.error('Failed to create category'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      kind === 'income' ? updateIncomeCategory(id, body) : updateExpenseCategory(id, body),
    onSuccess: () => {
      toast.success('Category updated');
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      setShowForm(false);
      setEditing(null);
    },
    onError: () => toast.error('Failed to update category'),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => (kind === 'income' ? deleteIncomeCategory(id) : deleteExpenseCategory(id)),
    onSuccess: (res, id) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      setSelectedIds((prev) => prev.filter((x) => x !== id));
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to delete category')),
  });

  const bulkDeleteMut = useMutation({
    mutationFn: (ids: string[]) =>
      kind === 'income' ? bulkDeleteIncomeCategories(ids) : bulkDeleteExpenseCategories(ids),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      setSelectedIds([]);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to delete categories')),
  });

  const categories = data?.data ?? [];
  const pageIds = categories.map((c) => c.id);
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...pageIds])]);
    }
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleDelete(item: CategoryItem) {
    if (
      !window.confirm(
        `Delete "${item.name}"?\n\nIf unused it will be removed. If linked to ${kindLabel} transactions or budgets, it will be hidden instead.`,
      )
    ) {
      return;
    }
    deleteMut.mutate(item.id);
  }

  function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    if (
      !window.confirm(
        `Delete ${selectedIds.length} selected ${kindLabel} categor${selectedIds.length === 1 ? 'y' : 'ies'}?\n\nCategories in use will be hidden; unused ones will be removed.`,
      )
    ) {
      return;
    }
    bulkDeleteMut.mutate(selectedIds);
  }

  if (isLoading) return <TableSkeleton rows={4} cols={5} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BulkSelectionBar
          selectedCount={selectedIds.length}
          onClear={() => setSelectedIds([])}
          onDelete={handleBulkDelete}
          deleting={bulkDeleteMut.isPending || deleteMut.isPending}
          label="category"
          pluralLabel="categories"
          deleteLabel="Delete selected"
        />
        <button
          type="button"
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] ml-auto"
        >
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </div>

      {categories.length === 0 ? (
        <EmptyState title="No categories" description={`Add ${kind} categories used in ${kind} transactions.`} />
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                <th className="w-10 py-3 px-4">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all categories"
                    className="rounded"
                  />
                </th>
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Name</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase hidden md:table-cell">Description</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="py-3 px-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(c.id)}
                      onChange={() => toggleRow(c.id)}
                      aria-label={`Select ${c.name}`}
                      className="rounded"
                    />
                  </td>
                  <td className="py-3 px-4 font-medium">{c.name}</td>
                  <td className="py-3 px-4 hidden md:table-cell text-slate-500">{c.description ?? '—'}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1 justify-end">
                      <button
                        type="button"
                        onClick={() => { setEditing(c); setShowForm(true); }}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs hover:bg-slate-100 dark:hover:bg-white/5"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        disabled={deleteMut.isPending || bulkDeleteMut.isPending}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <CategoryForm
          initial={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSubmit={(body) => {
            if (editing) updateMut.mutate({ id: editing.id, body });
            else createMut.mutate(body as { name: string; description?: string });
          }}
          saving={createMut.isPending || updateMut.isPending}
        />
      )}
    </div>
  );
}

function CategoryForm({
  initial,
  onClose,
  onSubmit,
  saving,
}: {
  initial: CategoryItem | null;
  onClose: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
  saving: boolean;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{initial ? 'Edit Category' : 'Add Category'}</h2>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              name,
              isActive,
              ...(description ? { description } : {}),
            });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="rounded" />
            Active
          </label>
          <button type="submit" disabled={saving} className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50">
            {saving ? 'Saving…' : initial ? 'Save Changes' : 'Create Category'}
          </button>
        </form>
      </div>
    </div>
  );
}
