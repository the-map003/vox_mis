'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, List, CalendarDays, ChevronLeft, ChevronRight,
  Eye, X,
} from 'lucide-react';
import { listEvents, getCalendarEvents, createEvent, deleteEvent, bulkDeleteEvents } from '@/services/events.service';
import type { EventListParams } from '@/services/events.service';
import { BulkSelectionBar } from '@/components/finance/BulkSelectionBar';
import { FinanceRowActions } from '@/components/finance/FinanceRowActions';
import { EventFormModal } from '@/components/events/EventFormModal';
import { EventsCalendar } from '@/components/events/EventsCalendar';
import { PageHeader } from '@/components/shared/PageHeader';
import { getApiErrorMessage } from '@/lib/apiErrors';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton } from '@/components/shared/LoadingSkeleton';
import { formatDateTime } from '@/lib/formatters';
import { EVENT_TYPES, EVENT_DELETE_ROLES, EVENT_MANAGE_ROLES } from '@/lib/constants';
import { hasAppRole } from '@/lib/roles';
import { regroupEventsByLocalDate } from '@/lib/reportPeriods';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/authStore';

export default function EventsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const hydrated = useAuthStore((s) => s.hydrated);
  const canManageEvents = hydrated && hasAppRole(role, EVENT_MANAGE_ROLES);
  const canLeadEvent = hydrated && hasAppRole(role, EVENT_DELETE_ROLES);
  const canDeleteEvent = canLeadEvent;
  const isMemberRole = hydrated && role === 'MEMBER';
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [type, setType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth() + 1);

  const listParams: EventListParams = {
    page, pageSize,
    ...(type ? { type } : {}),
    ...(dateFrom ? { dateFrom } : {}),
    ...(dateTo ? { dateTo } : {}),
  };

  const { data: listData, isLoading: listLoading } = useQuery({
    queryKey: ['events', listParams],
    queryFn: () => listEvents(listParams),
    enabled: view === 'list',
  });

  const { data: calData, isLoading: calLoading } = useQuery({
    queryKey: ['events-calendar', calYear, calMonth],
    queryFn: () => getCalendarEvents(calYear, calMonth),
    enabled: view === 'calendar',
  });

  const deleteMut = useMutation({
    mutationFn: deleteEvent,
    onSuccess: (_res, id) => {
      toast.success('Event deleted');
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['events-calendar'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to delete event')),
  });

  const bulkDeleteMut = useMutation({
    mutationFn: bulkDeleteEvents,
    onSuccess: (res) => {
      const count = res.data?.count ?? 0;
      toast.success(`Deleted ${count} event(s)`);
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['events-calendar'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to delete selected events')),
  });

  const createMut = useMutation({
    mutationFn: (body: Record<string, unknown>) => createEvent(body),
    onSuccess: () => {
      toast.success('Event created');
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['events-calendar'] });
      setShowForm(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to create event')),
  });

  const events = listData?.data ?? [];
  const pagination = listData?.pagination;
  const hasFilters = type || dateFrom || dateTo;
  const pageIds = events.map((ev) => ev.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  function resetFilters() {
    setType('');
    setDateFrom('');
    setDateTo('');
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

  function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    if (!confirm(`Delete ${selectedIds.length} selected event(s)? This cannot be undone.`)) return;
    bulkDeleteMut.mutate(selectedIds);
  }

  function prevMonth() {
    if (calMonth === 1) { setCalMonth(12); setCalYear(calYear - 1); }
    else setCalMonth(calMonth - 1);
  }

  function nextMonth() {
    if (calMonth === 12) { setCalMonth(1); setCalYear(calYear + 1); }
    else setCalMonth(calMonth + 1);
  }

  function goToToday() {
    const now = new Date();
    setCalYear(now.getFullYear());
    setCalMonth(now.getMonth() + 1);
  }

  const calendarEvents = useMemo(
    () => regroupEventsByLocalDate(calData?.data?.events ?? {}),
    [calData?.data?.events],
  );

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader
        title="Events"
        description={
          isMemberRole
            ? 'View upcoming events and mark your availability.'
            : 'Manage choir events, rehearsals, and masses.'
        }
        badge={
          pagination ? (
            <span className="rounded-full bg-[var(--accent-400)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-500)]">
              {pagination.totalItems}
            </span>
          ) : undefined
        }
        actions={
          canManageEvents ? (
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors"
            >
              <Plus className="h-4 w-4" />
              Create Event
            </button>
          ) : undefined
        }
      />

      {/* View Toggle & Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-[var(--border)] p-0.5">
          <button
            onClick={() => setView('list')}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
              view === 'list' ? 'bg-[var(--accent-400)] text-white' : 'text-slate-500 hover:text-slate-700',
            )}
          >
            <List className="h-3.5 w-3.5" /> List
          </button>
          <button
            onClick={() => setView('calendar')}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
              view === 'calendar' ? 'bg-[var(--accent-400)] text-white' : 'text-slate-500 hover:text-slate-700',
            )}
          >
            <CalendarDays className="h-3.5 w-3.5" /> Calendar
          </button>
        </div>

        {view === 'list' && (
          <>
            <select
              value={type}
              onChange={(e) => { setType(e.target.value); setPage(1); }}
              className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none"
            >
              <option value="">All Types</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>
              ))}
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              placeholder="From"
              className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              placeholder="To"
              className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
            {hasFilters && (
              <button onClick={resetFilters} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
                <X className="h-3 w-3" /> Reset
              </button>
            )}
          </>
        )}
      </div>

      {view === 'list' && canDeleteEvent && (
        <BulkSelectionBar
          selectedCount={selectedIds.length}
          onClear={() => setSelectedIds([])}
          onDelete={handleBulkDelete}
          deleting={bulkDeleteMut.isPending}
          deleteLabel="Delete selected"
          label="event"
        />
      )}

      {/* List View */}
      {view === 'list' && (
        <>
          {listLoading ? (
            <TableSkeleton rows={pageSize} cols={canDeleteEvent ? 7 : 6} />
          ) : events.length === 0 ? (
            <EmptyState
              title="No events found"
              description={hasFilters ? 'Try adjusting your filters.' : 'Create your first event to get started.'}
              action={
                !hasFilters ? (
                  <button
                    onClick={() => setShowForm(true)}
                    className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)]"
                  >
                    Create Event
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
                      {canDeleteEvent && (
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
                      <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Title</th>
                      <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Type</th>
                      <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden md:table-cell">Date</th>
                      <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden lg:table-cell">Location</th>
                      <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden md:table-cell">Attendance</th>
                      <th className="text-right py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((ev) => (
                      <tr key={ev.id} className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/50 dark:hover:bg-white/[.02] transition-colors">
                        {canDeleteEvent && (
                          <td className="py-3 px-4">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(ev.id)}
                              onChange={() => toggleRow(ev.id)}
                              className="rounded border-slate-300"
                              aria-label={`Select ${ev.title}`}
                            />
                          </td>
                        )}
                        <td className="py-3 px-4">
                          <Link href={`/events/${ev.id}`} className="font-medium hover:underline">
                            {ev.title}
                          </Link>
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={ev.type} />
                        </td>
                        <td className="py-3 px-4 hidden md:table-cell text-slate-500">
                          {formatDateTime(ev.eventDate)}
                        </td>
                        <td className="py-3 px-4 hidden lg:table-cell text-slate-500">
                          {ev.location ?? '—'}
                        </td>
                        <td className="py-3 px-4 hidden md:table-cell text-slate-500 font-mono text-xs">
                          {ev._count?.attendances ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {canLeadEvent ? (
                            <FinanceRowActions
                              variant="inline"
                              onView={() => router.push(`/events/${ev.id}`)}
                              onEdit={() => router.push(`/events/${ev.id}?edit=1`)}
                              onDelete={() => {
                                if (confirm('Delete this event?')) deleteMut.mutate(ev.id);
                              }}
                              showEdit
                              showDelete
                              deleteLabel="Delete event"
                            />
                          ) : (
                            <Link
                              href={`/events/${ev.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5"
                              title="View event"
                            >
                              <Eye className="h-3.5 w-3.5" /> View
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3">
                  <span className="text-xs text-slate-500">
                    Showing {(pagination.page - 1) * pagination.pageSize + 1}–{Math.min(pagination.page * pagination.pageSize, pagination.totalItems)} of {pagination.totalItems}
                  </span>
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
        </>
      )}

      {/* Calendar View */}
      {view === 'calendar' && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6">
          <EventsCalendar
            year={calYear}
            month={calMonth}
            events={calendarEvents}
            loading={calLoading}
            onPrevMonth={prevMonth}
            onNextMonth={nextMonth}
            onGoToday={goToToday}
          />
        </div>
      )}

      <EventFormModal
        mode="create"
        open={showForm}
        submitting={createMut.isPending}
        onClose={() => setShowForm(false)}
        onSubmit={(body) => createMut.mutate(body)}
      />
    </div>
  );
}
