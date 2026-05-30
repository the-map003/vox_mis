'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, HandCoins, ChevronRight } from 'lucide-react';
import { listEvents } from '@/services/events.service';
import { listContributions } from '@/services/finance.service';
import { formatCurrency, formatDateTime } from '@/lib/formatters';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { useAuthStore } from '@/store/authStore';

export function MemberDashboard() {
  const user = useAuthStore((s) => s.user);
  const memberName = user?.memberName ?? user?.email?.split('@')[0] ?? 'Member';

  const { data: eventsData, isLoading: loadingEvents } = useQuery({
    queryKey: ['events', 'member-upcoming'],
    queryFn: () => listEvents({ upcoming: true, page: 1, pageSize: 8 }),
  });

  const { data: contributionsData, isLoading: loadingContributions } = useQuery({
    queryKey: ['contributions', 'my-recent'],
    queryFn: () => listContributions({ page: 1, pageSize: 5 }),
  });

  const upcoming = eventsData?.data ?? [];
  const contributions = contributionsData?.data ?? [];

  return (
    <div className="max-w-7xl space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
        <h1 className="font-display text-2xl font-semibold">Welcome, {memberName}</h1>
        <p className="mt-1 text-sm text-slate-500">
          View events, mark your availability, and check your contribution history.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-[var(--accent-500)]" />
              <h2 className="font-semibold">Upcoming events</h2>
            </div>
            <Link
              href="/events"
              className="text-xs font-medium text-[var(--accent-500)] hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {loadingEvents ? (
              <p className="p-5 text-sm text-slate-500">Loading events…</p>
            ) : upcoming.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="No upcoming events"
                  description="Check back when new rehearsals or masses are scheduled."
                />
              </div>
            ) : (
              upcoming.map((ev) => (
                <Link
                  key={ev.id}
                  href={`/events/${ev.id}`}
                  className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50/80 dark:hover:bg-white/[.02] transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{ev.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {formatDateTime(ev.eventDate)}
                      {ev.location ? ` · ${ev.location}` : ''}
                    </div>
                  </div>
                  <StatusBadge status={ev.type} />
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <HandCoins className="h-5 w-5 text-[var(--accent-500)]" />
              <h2 className="font-semibold">My contributions</h2>
            </div>
            <Link
              href="/finance/contributions"
              className="text-xs font-medium text-[var(--accent-500)] hover:underline"
            >
              Full history
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {loadingContributions ? (
              <p className="p-5 text-sm text-slate-500">Loading contributions…</p>
            ) : contributions.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="No contributions yet"
                  description="Your payment records will appear here when recorded by the treasurer."
                />
              </div>
            ) : (
              contributions.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      {c.contributionType?.name ?? 'Contribution'}
                    </div>
                    <div className="text-xs text-slate-500">
                      {c.periodMonth}/{c.periodYear}
                      {c.paidDate ? ` · Paid ${new Date(c.paidDate).toLocaleDateString()}` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold">{formatCurrency(c.amount)}</div>
                    <StatusBadge status={c.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
