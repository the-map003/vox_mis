'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, X, Archive } from 'lucide-react';
import { toast } from 'sonner';
import {
  listMembers,
  listDepartments,
  deleteMember,
  bulkDeleteMembers,
  permanentDeleteMember,
  bulkPermanentDeleteMembers,
} from '@/services/members.service';
import { getApiErrorMessage } from '@/lib/apiErrors';
import type { MemberListItem } from '@/services/members.service';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton } from '@/components/shared/LoadingSkeleton';
import { FinanceRowActions } from '@/components/finance/FinanceRowActions';
import { BulkSelectionBar } from '@/components/finance/BulkSelectionBar';
import { formatDate } from '@/lib/formatters';
import {
  VOICE_PART_LABELS,
  MEMBER_STATUSES,
  VOICE_PARTS,
  DEPARTMENT_READ_ROLES,
  MEMBER_MANAGE_ROLES,
  MEMBER_ARCHIVE_ROLES,
  MEMBER_PERMANENT_DELETE_ROLES,
  MEMBER_LIST_ROLES,
} from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { hasAppRole } from '@/lib/roles';

export default function MembersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const hydrated = useAuthStore((s) => s.hydrated);
  const role = useAuthStore((s) => s.user?.role);

  const canManage = hydrated && hasAppRole(role, MEMBER_MANAGE_ROLES);
  const canArchive = hydrated && hasAppRole(role, MEMBER_ARCHIVE_ROLES);
  const canPermanentDelete = hydrated && hasAppRole(role, MEMBER_PERMANENT_DELETE_ROLES);
  const canListMembers = hydrated && hasAppRole(role, MEMBER_LIST_ROLES);

  useEffect(() => {
    if (hydrated && role && !hasAppRole(role, MEMBER_LIST_ROLES)) {
      router.replace('/dashboard');
    }
  }, [hydrated, role, router]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  useEffect(() => {
    const fromUrl = searchParams.get('status');
    if (fromUrl) setStatus(fromUrl);
  }, [searchParams]);
  const [voicePart, setVoicePart] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const debouncedQ = q;

  const { data, isLoading } = useQuery({
    queryKey: ['members', { page, pageSize, q: debouncedQ, status, voicePart, departmentId }],
    queryFn: () =>
      listMembers({
        page,
        pageSize,
        ...(debouncedQ ? { q: debouncedQ } : {}),
        ...(status ? { status } : {}),
        ...(voicePart ? { voicePart } : {}),
        ...(departmentId ? { departmentId } : {}),
      }),
  });

  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: listDepartments,
    enabled: hydrated && hasAppRole(role, DEPARTMENT_READ_ROLES),
    retry: false,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMember,
    onSuccess: (_res, id) => {
      toast.success('Member archived');
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to archive member')),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: bulkDeleteMembers,
    onSuccess: (res) => {
      const count = res.data?.count ?? 0;
      toast.success(`Archived ${count} member(s)`);
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to archive selected members')),
  });

  const permanentDeleteMutation = useMutation({
    mutationFn: permanentDeleteMember,
    onSuccess: (_res, id) => {
      toast.success('Member permanently deleted');
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to permanently delete member')),
  });

  const bulkPermanentDeleteMutation = useMutation({
    mutationFn: bulkPermanentDeleteMembers,
    onSuccess: (res) => {
      const count = res.data?.count ?? 0;
      toast.success(`Permanently deleted ${count} member(s)`);
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to permanently delete selected members')),
  });

  const members = data?.data ?? [];
  const pagination = data?.pagination;
  const hasFilters = q || status || voicePart || departmentId;
  const pageIds = members.map((m) => m.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  function resetFilters() {
    setQ('');
    setStatus('');
    setVoicePart('');
    setDepartmentId('');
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

  function handleView(member: MemberListItem) {
    router.push(`/members/${member.id}`);
  }

  function handleEdit(member: MemberListItem) {
    router.push(`/members/${member.id}/edit`);
  }

  function handleArchive(member: MemberListItem) {
    if (
      !window.confirm(
        `Archive ${member.firstName} ${member.lastName}? Their status will be set to Alumni. They remain in the database and can be found with the Alumni filter.`,
      )
    ) {
      return;
    }
    deleteMutation.mutate(member.id);
  }

  function handlePermanentDelete(member: MemberListItem) {
    const typed = window.prompt(
      `PERMANENTLY delete ${member.firstName} ${member.lastName}?\n\nThis erases their profile, login, contributions, and attendance. It cannot be undone.\n\nType member number "${member.memberNumber}" to confirm:`,
    );
    if (typed === null) return;
    if (typed !== member.memberNumber) {
      toast.error('Confirmation did not match — member was not deleted.');
      return;
    }
    permanentDeleteMutation.mutate(member.id);
  }

  function handleBulkArchive() {
    if (selectedIds.length === 0) return;
    if (
      !window.confirm(
        `Archive ${selectedIds.length} selected member(s)? Their status will be set to Alumni.`,
      )
    ) {
      return;
    }
    bulkDeleteMutation.mutate(selectedIds);
  }

  function handleBulkPermanentDelete() {
    if (selectedIds.length === 0) return;
    if (
      !window.confirm(
        `PERMANENTLY delete ${selectedIds.length} member(s)? All related contributions and attendance will be erased. This cannot be undone.`,
      )
    ) {
      return;
    }
    bulkPermanentDeleteMutation.mutate(selectedIds);
  }

  if (hydrated && !canListMembers) return null;

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader
        title="Members"
        description="Archive marks members as Alumni (kept for history). Permanent delete erases all data — Super Admin only."
        badge={
          pagination ? (
            <span className="rounded-full bg-[var(--accent-400)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-500)]">
              {pagination.totalItems}
            </span>
          ) : undefined
        }
        actions={
          canManage ? (
            <Link
              href="/members/new"
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Member
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search name, member #, phone…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-[var(--border)] bg-transparent py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option value="">All Status</option>
          {MEMBER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
        <select
          value={voicePart}
          onChange={(e) => {
            setVoicePart(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option value="">All Voices</option>
          {VOICE_PARTS.map((v) => (
            <option key={v} value={v}>
              {VOICE_PART_LABELS[v]}
            </option>
          ))}
        </select>
        <select
          value={departmentId}
          onChange={(e) => {
            setDepartmentId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option value="">All Departments</option>
          {(departments?.data ?? []).map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        {hasFilters && (
          <button
            onClick={resetFilters}
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
          >
            <X className="h-3 w-3" /> Reset
          </button>
        )}
      </div>

      {canArchive && (
        <BulkSelectionBar
          selectedCount={selectedIds.length}
          onClear={() => setSelectedIds([])}
          onDelete={handleBulkArchive}
          deleting={bulkDeleteMutation.isPending}
          deleteLabel="Archive selected"
          label="member"
          onPermanentDelete={canPermanentDelete ? handleBulkPermanentDelete : undefined}
          permanentDeleting={bulkPermanentDeleteMutation.isPending}
          permanentDeleteLabel="Delete permanently"
        />
      )}

      {isLoading ? (
        <TableSkeleton rows={pageSize} cols={8} />
      ) : members.length === 0 ? (
        <EmptyState
          title="No members found"
          description={hasFilters ? 'Try adjusting your filters.' : 'Add your first member to get started.'}
          action={
            !hasFilters && canManage ? (
              <Link
                href="/members/new"
                className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)]"
              >
                Add Member
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                  {canArchive && (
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
                  <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">
                    Member #
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">
                    Name
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden md:table-cell">
                    Voice
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden lg:table-cell">
                    Department
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden lg:table-cell">
                    Joined
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden md:table-cell">
                    Phone
                  </th>
                  <th className="text-right py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr
                    key={m.id}
                    className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/50 dark:hover:bg-white/[.02] transition-colors"
                  >
                    {canArchive && (
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(m.id)}
                          onChange={() => toggleRow(m.id)}
                          className="rounded border-slate-300"
                          aria-label={`Select ${m.firstName} ${m.lastName}`}
                        />
                      </td>
                    )}
                    <td className="py-3 px-4 font-mono text-[var(--primary-500)]">{m.memberNumber}</td>
                    <td className="py-3 px-4 font-medium">
                      {m.firstName} {m.lastName}
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      {m.voicePart ? (
                        <StatusBadge status={m.voicePart} />
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell text-slate-600 dark:text-slate-400">
                      {m.department?.name ?? '—'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell text-slate-500">
                      {formatDate(m.joinDate)}
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell text-slate-500 font-mono text-xs">
                      {m.phone ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <FinanceRowActions
                        onView={() => handleView(m)}
                        onEdit={canManage ? () => handleEdit(m) : undefined}
                        onDelete={canArchive ? () => handleArchive(m) : undefined}
                        showEdit={canManage}
                        showDelete={canArchive}
                        deleteLabel="Archive member"
                        deleteIcon={Archive}
                        onPermanentDelete={
                          canPermanentDelete ? () => handlePermanentDelete(m) : undefined
                        }
                        permanentDeleteLabel="Delete permanently"
                        disabled={deleteMutation.isPending || permanentDeleteMutation.isPending}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">
                  Showing {(pagination.page - 1) * pagination.pageSize + 1}–
                  {Math.min(pagination.page * pagination.pageSize, pagination.totalItems)} of{' '}
                  {pagination.totalItems}
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="rounded border border-[var(--border)] bg-transparent px-2 py-1 text-xs outline-none"
                >
                  {[10, 25, 50].map((n) => (
                    <option key={n} value={n}>
                      {n} / page
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-1">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className={cn(
                    'rounded px-3 py-1 text-xs border border-[var(--border)]',
                    page <= 1 ? 'opacity-40' : 'hover:bg-slate-100 dark:hover:bg-white/5',
                  )}
                >
                  Prev
                </button>
                <button
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage(page + 1)}
                  className={cn(
                    'rounded px-3 py-1 text-xs border border-[var(--border)]',
                    page >= pagination.totalPages ? 'opacity-40' : 'hover:bg-slate-100 dark:hover:bg-white/5',
                  )}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
