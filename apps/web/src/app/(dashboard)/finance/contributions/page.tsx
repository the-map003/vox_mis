'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, X, Receipt, CalendarPlus, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  listContributions,
  getContributionSummary,
  createContribution,
  updateContribution,
  deleteContribution,
  bulkDeleteContributions,
  bulkUpdateContributionStatus,
  generateContributionsDues,
  getNextContributionReceiptNumber,
  getOverdueContributions,
  listContributionTypes,
  type ContributionItem,
  type OverdueContributionItem,
} from '@/services/finance.service';
import { listMembers } from '@/services/members.service';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton, CardSkeleton } from '@/components/shared/LoadingSkeleton';
import { FinanceRowActions } from '@/components/finance/FinanceRowActions';
import { DetailDrawer } from '@/components/finance/DetailDrawer';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { CONTRIBUTION_STATUSES, CONTRIBUTION_MANAGE_ROLES, MEMBER_CONTRIBUTION_VIEW_ROLES } from '@/lib/constants';
import { hasAppRole } from '@/lib/roles';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function ContributionsPage() {
  const queryClient = useQueryClient();
  const userRole = useAuthStore((s) => s.user?.role);
  const canManage = !!userRole && (CONTRIBUTION_MANAGE_ROLES as readonly string[]).includes(userRole);
  const isMemberView = hasAppRole(userRole, MEMBER_CONTRIBUTION_VIEW_ROLES);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [memberSearch, setMemberSearch] = useState('');
  const [status, setStatus] = useState('');
  const [periodMonth, setPeriodMonth] = useState<number | ''>('');
  const [periodYear, setPeriodYear] = useState<number | ''>(currentYear);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [panelMode, setPanelMode] = useState<'add' | 'edit' | null>(null);
  const [viewItem, setViewItem] = useState<ContributionItem | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showGenerateDues, setShowGenerateDues] = useState(false);
  const [showOverdue, setShowOverdue] = useState(false);
  const [bulkStatus, setBulkStatus] = useState('PAID');

  // Form state
  const [formMemberId, setFormMemberId] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formPaidDate, setFormPaidDate] = useState('');
  const [formStatus, setFormStatus] = useState<string>('PAID');
  const [formPaymentMethod, setFormPaymentMethod] = useState('');
  const [formReceiptNumber, setFormReceiptNumber] = useState('');
  const [formPeriodMonth, setFormPeriodMonth] = useState(currentMonth);
  const [formPeriodYear, setFormPeriodYear] = useState(currentYear);
  const [formContributionTypeId, setFormContributionTypeId] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['contributions', { page, pageSize, status, periodMonth, periodYear }],
    queryFn: () =>
      listContributions({
        page,
        pageSize,
        ...(status ? { status } : {}),
        ...(periodMonth ? { periodMonth: Number(periodMonth) } : {}),
        ...(periodYear ? { periodYear: Number(periodYear) } : {}),
      }),
  });

  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: ['contributions-summary'],
    queryFn: getContributionSummary,
    enabled: !isMemberView,
  });

  const { data: membersData } = useQuery({
    queryKey: ['members-dropdown', memberSearch],
    enabled: !isMemberView,
    queryFn: () => listMembers({ page: 1, pageSize: 50, ...(memberSearch ? { q: memberSearch } : {}) }),
  });

  const { data: typesData } = useQuery({
    queryKey: ['contribution-types'],
    queryFn: listContributionTypes,
  });

  const { data: overdueData } = useQuery({
    queryKey: ['contributions-overdue'],
    queryFn: getOverdueContributions,
    enabled: showOverdue,
  });

  const mutation = useMutation({
    mutationFn: createContribution,
    onSuccess: () => {
      toast.success('Payment recorded successfully');
      queryClient.invalidateQueries({ queryKey: ['contributions'] });
      queryClient.invalidateQueries({ queryKey: ['contributions-summary'] });
      closePanel();
    },
    onError: () => toast.error('Failed to record payment'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => updateContribution(id, body),
    onSuccess: () => {
      toast.success('Contribution updated');
      queryClient.invalidateQueries({ queryKey: ['contributions'] });
      queryClient.invalidateQueries({ queryKey: ['contributions-summary'] });
      closePanel();
    },
    onError: () => toast.error('Failed to update contribution'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteContribution,
    onSuccess: () => {
      toast.success('Contribution deleted');
      queryClient.invalidateQueries({ queryKey: ['contributions'] });
      queryClient.invalidateQueries({ queryKey: ['contributions-summary'] });
    },
    onError: () => toast.error('Failed to delete contribution'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: bulkDeleteContributions,
    onSuccess: (res) => {
      toast.success(`Deleted ${res.data?.count ?? selectedIds.length} contribution(s)`);
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['contributions'] });
      queryClient.invalidateQueries({ queryKey: ['contributions-summary'] });
    },
    onError: () => toast.error('Failed to delete selected contributions'),
  });

  const bulkStatusMutation = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: string }) => bulkUpdateContributionStatus(ids, status),
    onSuccess: (res) => {
      toast.success(`Updated ${res.data?.count ?? selectedIds.length} contribution(s)`);
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['contributions'] });
      queryClient.invalidateQueries({ queryKey: ['contributions-summary'] });
    },
    onError: () => toast.error('Failed to update selected contributions'),
  });

  const generateDuesMutation = useMutation({
    mutationFn: generateContributionsDues,
    onSuccess: (res) => {
      toast.success(`Generated ${res.data?.created ?? 0} due(s)`);
      queryClient.invalidateQueries({ queryKey: ['contributions'] });
      queryClient.invalidateQueries({ queryKey: ['contributions-summary'] });
      setShowGenerateDues(false);
    },
    onError: () => toast.error('Failed to generate monthly dues'),
  });

  const contributions = data?.data ?? [];
  const contributionTypes = typesData?.data ?? [];
  const overdueList = overdueData?.data ?? [];
  const pagination = data?.pagination;
  const hasFilters = status || periodMonth || periodYear;
  const pageIds = contributions.map((c) => c.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const summary = summaryData?.data;
  const paidTotal = summary?.byStatus?.find((s) => s.status === 'PAID')?._sum?.amount ?? 0;
  const pendingTotal = summary?.byStatus?.find((s) => s.status === 'PENDING')?._sum?.amount ?? 0;
  const overdueTotal = summary?.byStatus?.find((s) => s.status === 'OVERDUE')?._sum?.amount ?? 0;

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
      const res = await getNextContributionReceiptNumber();
      if (res.data?.receiptNumber) setFormReceiptNumber(res.data.receiptNumber);
    } catch {
      /* server will assign on save */
    }
  }

  function openEditPanel(item: ContributionItem) {
    setEditingId(item.id);
    setFormMemberId(item.memberId);
    setFormAmount(String(item.amount));
    setFormDueDate(item.dueDate.slice(0, 10));
    setFormPaidDate(item.paidDate ? item.paidDate.slice(0, 10) : '');
    setFormStatus(item.status);
    setFormPaymentMethod(item.paymentMethod ?? '');
    setFormReceiptNumber(item.receiptNumber ?? '');
    setFormPeriodMonth(item.periodMonth ?? currentMonth);
    setFormPeriodYear(item.periodYear ?? currentYear);
    setFormContributionTypeId(item.contributionTypeId);
    setFormNotes(item.notes ?? '');
    setPanelMode('edit');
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

  function handleDelete(item: ContributionItem) {
    if (!window.confirm(`Delete contribution for ${item.member.firstName} ${item.member.lastName}?`)) return;
    deleteMutation.mutate(item.id);
  }

  function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected contribution(s)? This cannot be undone.`)) return;
    bulkDeleteMutation.mutate(selectedIds);
  }

  function handleBulkStatus() {
    if (selectedIds.length === 0) return;
    bulkStatusMutation.mutate({ ids: selectedIds, status: bulkStatus });
  }

  function onContributionTypeChange(typeId: string) {
    setFormContributionTypeId(typeId);
    const selected = contributionTypes.find((t) => t.id === typeId);
    if (selected && !formAmount) {
      setFormAmount(String(selected.defaultAmount));
    }
  }

  function resetForm() {
    setFormMemberId('');
    setFormAmount('');
    setFormDueDate('');
    setFormPaidDate('');
    setFormStatus('PAID');
    setFormPaymentMethod('');
    setFormReceiptNumber('');
    setFormPeriodMonth(currentMonth);
    setFormPeriodYear(currentYear);
    setFormContributionTypeId('');
    setFormNotes('');
  }

  function resetFilters() {
    setStatus('');
    setPeriodMonth('');
    setPeriodYear(currentYear);
    setPage(1);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      memberId: formMemberId,
      contributionTypeId: formContributionTypeId,
      amount: Number(formAmount),
      dueDate: new Date(formDueDate).toISOString(),
      ...(formPaidDate ? { paidDate: new Date(formPaidDate).toISOString() } : {}),
      status: formStatus,
      paymentMethod: formPaymentMethod || undefined,
      receiptNumber: formReceiptNumber || undefined,
      periodMonth: formPeriodMonth,
      periodYear: formPeriodYear,
      notes: formNotes || undefined,
    };

    if (panelMode === 'edit' && editingId) {
      updateMutation.mutate({ id: editingId, body: payload });
    } else {
      mutation.mutate(payload);
    }
  }

  function formatPeriod(c: ContributionItem) {
    if (c.periodMonth && c.periodYear) {
      return `${String(c.periodMonth).padStart(2, '0')}/${c.periodYear}`;
    }
    return '—';
  }

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader
        title={isMemberView ? 'My Contributions' : 'Contributions'}
        description={
          isMemberView
            ? 'Your contribution payment history.'
            : 'Track and manage member contribution payments.'
        }
        badge={
          pagination ? (
            <span className="rounded-full bg-[var(--accent-400)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-500)]">
              {pagination.totalItems}
            </span>
          ) : undefined
        }
        actions={
          canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOverdue(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
              >
                <AlertCircle className="h-4 w-4" />
                Overdue
              </button>
              <button
                type="button"
                onClick={() => setShowGenerateDues(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
              >
                <CalendarPlus className="h-4 w-4" />
                Generate Dues
              </button>
              <button
                onClick={openAddPanel}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors"
              >
                <Plus className="h-4 w-4" />
                Record Payment
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Summary Cards */}
      {!isMemberView && (summaryLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Collected</p>
            <p className="mt-2 text-2xl font-semibold font-mono text-emerald-600 dark:text-emerald-400">
              {formatCurrency(paidTotal)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Pending</p>
            <p className="mt-2 text-2xl font-semibold font-mono text-amber-600 dark:text-amber-400">
              {formatCurrency(pendingTotal)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Overdue</p>
            <p className="mt-2 text-2xl font-semibold font-mono text-red-600 dark:text-red-400">
              {formatCurrency(overdueTotal)}
            </p>
          </div>
        </div>
      ))}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
        >
          <option value="">All Status</option>
          {CONTRIBUTION_STATUSES.map((s) => (
            <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
          ))}
        </select>
        <select
          value={periodMonth}
          onChange={(e) => { setPeriodMonth(e.target.value ? Number(e.target.value) : ''); setPage(1); }}
          className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
        >
          <option value="">All Months</option>
          {MONTHS.map((m, i) => (
            <option key={i + 1} value={i + 1}>{m}</option>
          ))}
        </select>
        <select
          value={periodYear}
          onChange={(e) => { setPeriodYear(e.target.value ? Number(e.target.value) : ''); setPage(1); }}
          className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
        >
          <option value="">All Years</option>
          {Array.from({ length: 5 }, (_, i) => currentYear - i).map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        {hasFilters && (
          <button onClick={resetFilters} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
            <X className="h-3 w-3" /> Reset
          </button>
        )}
      </div>

      {canManage && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-400)]/30 bg-[var(--accent-400)]/5 px-4 py-3">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium text-[var(--accent-500)]">{selectedIds.length} selected</span>
            <button type="button" onClick={() => setSelectedIds([])} className="text-slate-500 hover:text-slate-700 text-xs">
              Clear
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5 text-sm"
            >
              {CONTRIBUTION_STATUSES.map((s) => (
                <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleBulkStatus}
              disabled={bulkStatusMutation.isPending}
              className="rounded-lg bg-[var(--accent-400)] px-3 py-1.5 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
            >
              Update status
            </button>
            <button
              type="button"
              onClick={handleBulkDelete}
              disabled={bulkDeleteMutation.isPending}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
            >
              Delete selected
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      {isLoading ? (
        <TableSkeleton rows={pageSize} cols={8} />
      ) : contributions.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-8 w-8 text-slate-400" />}
          title="No contributions found"
          description={hasFilters ? 'Try adjusting your filters.' : 'Record the first payment to get started.'}
          action={
            !hasFilters && canManage ? (
              <button
                onClick={openAddPanel}
                className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)]"
              >
                Record Payment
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
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Member</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider hidden md:table-cell">Type</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Period</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Amount</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider hidden lg:table-cell">Due Date</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider hidden lg:table-cell">Paid Date</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider hidden xl:table-cell">Receipt #</th>
                  {canManage && (
                    <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {contributions.map((c) => (
                  <tr key={c.id} className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/50 dark:hover:bg-white/[.02] transition-colors">
                    {canManage && (
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(c.id)}
                          onChange={() => toggleRow(c.id)}
                          className="rounded border-slate-300"
                          aria-label={`Select contribution for ${c.member.firstName} ${c.member.lastName}`}
                        />
                      </td>
                    )}
                    <td className="py-3 px-4 font-medium">
                      {c.member.firstName} {c.member.lastName}
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell text-slate-600 dark:text-slate-400">
                      {c.contributionType.name}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">
                      {formatPeriod(c)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium">
                      {formatCurrency(c.amount)}
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell text-slate-500">
                      {formatDate(c.dueDate)}
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell text-slate-500">
                      {c.paidDate ? formatDate(c.paidDate) : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3 px-4 hidden xl:table-cell font-mono text-xs text-slate-500">
                      {c.receiptNumber ?? '—'}
                    </td>
                    {canManage && (
                      <td className="py-3 px-4 text-right">
                        <FinanceRowActions
                          onView={() => setViewItem(c)}
                          onEdit={() => openEditPanel(c)}
                          onDelete={() => handleDelete(c)}
                          disabled={deleteMutation.isPending}
                        />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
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

      {/* Slide-in Panel */}
      {viewItem && (
        <DetailDrawer
          title="Contribution Details"
          onClose={() => setViewItem(null)}
          fields={[
            { label: 'Member', value: `${viewItem.member.firstName} ${viewItem.member.lastName} (${viewItem.member.memberNumber})` },
            { label: 'Type', value: viewItem.contributionType.name },
            { label: 'Period', value: formatPeriod(viewItem) },
            { label: 'Amount', value: formatCurrency(viewItem.amount) },
            { label: 'Due Date', value: formatDate(viewItem.dueDate) },
            { label: 'Paid Date', value: viewItem.paidDate ? formatDate(viewItem.paidDate) : '—' },
            { label: 'Status', value: viewItem.status },
            { label: 'Payment Method', value: viewItem.paymentMethod ?? '—' },
            { label: 'Receipt #', value: viewItem.receiptNumber ?? '—' },
            { label: 'Notes', value: viewItem.notes ?? '—' },
          ]}
        />
      )}

      {panelMode && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={closePanel} />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[var(--card)] shadow-xl border-l border-[var(--border)] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h2 className="text-lg font-semibold">
                {panelMode === 'edit' ? 'Update Contribution' : 'Record Payment'}
              </h2>
              <button onClick={closePanel} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Member</label>
                <input
                  type="text"
                  placeholder="Search member…"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40 mb-1"
                />
                <select
                  required
                  value={formMemberId}
                  onChange={(e) => setFormMemberId(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                >
                  <option value="">Select member</option>
                  {(membersData?.data ?? []).map((m) => (
                    <option key={m.id} value={m.id}>{m.firstName} {m.lastName} ({m.memberNumber})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Contribution Type</label>
                <select
                  required
                  value={formContributionTypeId}
                  onChange={(e) => onContributionTypeChange(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                >
                  <option value="">Select type</option>
                  {contributionTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({formatCurrency(t.defaultAmount)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Amount</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  >
                    {CONTRIBUTION_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Period Month</label>
                  <select
                    value={formPeriodMonth}
                    onChange={(e) => setFormPeriodMonth(Number(e.target.value))}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  >
                    {MONTHS.map((m, i) => (
                      <option key={i + 1} value={i + 1}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Period Year</label>
                  <input
                    type="number"
                    value={formPeriodYear}
                    onChange={(e) => setFormPeriodYear(Number(e.target.value))}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Due Date</label>
                  <input
                    required
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Paid Date</label>
                  <input
                    type="date"
                    value={formPaidDate}
                    onChange={(e) => setFormPaidDate(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Payment Method</label>
                  <input
                    value={formPaymentMethod}
                    onChange={(e) => setFormPaymentMethod(e.target.value)}
                    placeholder="e.g. Cash, MoMo"
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Receipt #</label>
                  <input
                    value={formReceiptNumber}
                    onChange={(e) => setFormReceiptNumber(e.target.value)}
                    placeholder={panelMode === 'add' ? 'RCT-00001' : 'Receipt number'}
                    className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                  {panelMode === 'add' && (
                    <p className="mt-1 text-xs text-slate-500">Auto-filled like member numbers. Edit before saving or leave blank to assign on save.</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                />
              </div>

              <button
                type="submit"
                disabled={mutation.isPending || updateMutation.isPending}
                className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50 transition-colors"
              >
                {mutation.isPending || updateMutation.isPending
                  ? 'Saving…'
                  : panelMode === 'edit'
                    ? 'Save Changes'
                    : 'Record Payment'}
              </button>
            </form>
          </div>
        </>
      )}

      {showGenerateDues && (
        <GenerateDuesModal
          types={contributionTypes}
          onClose={() => setShowGenerateDues(false)}
          onSubmit={(body) => generateDuesMutation.mutate(body)}
          saving={generateDuesMutation.isPending}
        />
      )}

      {showOverdue && (
        <OverdueModal items={overdueList} onClose={() => setShowOverdue(false)} />
      )}
    </div>
  );
}

function GenerateDuesModal({
  types,
  onClose,
  onSubmit,
  saving,
}: {
  types: Array<{ id: string; name: string; defaultAmount: string | number }>;
  onClose: () => void;
  onSubmit: (body: { month: number; year: number; contributionTypeId: string }) => void;
  saving: boolean;
}) {
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const [typeId, setTypeId] = useState(types[0]?.id ?? '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Generate Monthly Dues</h2>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5"><X className="h-5 w-5" /></button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ month, year, contributionTypeId: typeId });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium mb-1">Contribution Type</label>
            <select required value={typeId} onChange={(e) => setTypeId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm">
              {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Month</label>
              <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm">
                {MONTHS.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Year</label>
              <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm" />
            </div>
          </div>
          <p className="text-xs text-slate-500">Creates PENDING dues for all active members who do not already have a record for this period.</p>
          <button type="submit" disabled={saving || !typeId} className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50">
            {saving ? 'Generating…' : 'Generate Dues'}
          </button>
        </form>
      </div>
    </div>
  );
}

function OverdueModal({
  items,
  onClose,
}: {
  items: OverdueContributionItem[];
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-3xl max-h-[85vh] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <h2 className="text-lg font-semibold">Overdue Contributions ({items.length})</h2>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto p-4">
          {items.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">No overdue contributions.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase">Member</th>
                  <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase">Type</th>
                  <th className="text-right py-2 px-3 text-xs text-slate-500 uppercase">Amount</th>
                  <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase hidden md:table-cell">Phone</th>
                  <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase hidden lg:table-cell">Due</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-2 px-3 font-medium">{c.member.firstName} {c.member.lastName}</td>
                    <td className="py-2 px-3">{c.contributionType.name}</td>
                    <td className="py-2 px-3 text-right font-mono">{formatCurrency(c.amount)}</td>
                    <td className="py-2 px-3 hidden md:table-cell text-slate-500">{c.member.phone ?? c.member.whatsappNumber ?? '—'}</td>
                    <td className="py-2 px-3 hidden lg:table-cell text-slate-500">{formatDate(c.dueDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
