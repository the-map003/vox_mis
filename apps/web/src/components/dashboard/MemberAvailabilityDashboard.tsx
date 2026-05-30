'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, ChevronDown, ChevronRight, CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import { getUpcomingMemberAvailability } from '@/services/attendance.service';
import { formatDateTime } from '@/lib/formatters';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { cn } from '@/lib/utils';

export function MemberAvailabilityDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['attendance', 'upcoming-availability'],
    queryFn: getUpcomingMemberAvailability,
  });

  const groups = data?.data ?? [];
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 animate-pulse h-48" />
    );
  }

  if (groups.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
        <div className="flex items-center gap-2 mb-3">
          <CalendarCheck className="h-5 w-5 text-[var(--accent-500)]" />
          <h2 className="font-semibold">Member availability</h2>
        </div>
        <EmptyState
          title="No upcoming events"
          description="When events are scheduled, member availability responses will appear here."
        />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-[var(--accent-500)]" />
          <div>
            <h2 className="font-semibold">Member availability</h2>
            <p className="text-xs text-slate-500 mt-0.5">Responses members marked before each event</p>
          </div>
        </div>
        <Link href="/events" className="text-xs font-medium text-[var(--accent-500)] hover:underline">
          All events
        </Link>
      </div>

      <div className="divide-y divide-[var(--border)]">
        {groups.map((group) => {
          const open = expandedId === group.event.id;
          const { summary } = group;
          return (
            <div key={group.event.id}>
              <button
                type="button"
                onClick={() => setExpandedId(open ? null : group.event.id)}
                className="w-full flex items-start gap-3 px-5 py-4 text-left hover:bg-slate-50/80 dark:hover:bg-white/[.02] transition-colors"
              >
                {open ? (
                  <ChevronDown className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                ) : (
                  <ChevronRight className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-sm">{group.event.title}</span>
                    <StatusBadge status={group.event.type} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDateTime(group.event.eventDate)}
                    {group.event.location ? ` · ${group.event.location}` : ''}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <SummaryPill icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Available" count={summary.available} tone="emerald" />
                    <SummaryPill icon={<XCircle className="h-3.5 w-3.5" />} label="Unavailable" count={summary.unavailable} tone="red" />
                    <SummaryPill icon={<HelpCircle className="h-3.5 w-3.5" />} label="No response" count={summary.undeclared} tone="slate" />
                  </div>
                </div>
                <Link
                  href={`/events/${group.event.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-xs font-medium text-[var(--accent-500)] hover:underline shrink-0"
                >
                  Open
                </Link>
              </button>

              {open && (
                <div className="px-5 pb-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <MemberList
                    title="Available"
                    tone="emerald"
                    members={group.available.map((m) => ({
                      id: m.id,
                      name: `${m.firstName} ${m.lastName}`,
                      sub: m.memberNumber,
                    }))}
                  />
                  <MemberList
                    title="Not available"
                    tone="red"
                    members={group.unavailable.map((m) => ({
                      id: m.id,
                      name: `${m.firstName} ${m.lastName}`,
                      sub: m.reason ? `${m.memberNumber} — ${m.reason}` : m.memberNumber,
                    }))}
                  />
                  <MemberList
                    title="No response yet"
                    tone="slate"
                    members={group.undeclared.map((m) => ({
                      id: m.id,
                      name: `${m.firstName} ${m.lastName}`,
                      sub: m.memberNumber,
                    }))}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SummaryPill({
  icon,
  label,
  count,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  count: number;
  tone: 'emerald' | 'red' | 'slate';
}) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300',
    red: 'bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-300',
    slate: 'bg-slate-100 text-slate-700 dark:bg-white/5 dark:text-slate-300',
  };
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone])}>
      {icon}
      {count} {label}
    </span>
  );
}

function MemberList({
  title,
  tone,
  members,
}: {
  title: string;
  tone: 'emerald' | 'red' | 'slate';
  members: Array<{ id: string; name: string; sub: string }>;
}) {
  const border = {
    emerald: 'border-emerald-200/80 dark:border-emerald-800/40',
    red: 'border-red-200/80 dark:border-red-800/40',
    slate: 'border-[var(--border)]',
  }[tone];

  return (
    <div className={cn('rounded-xl border p-3', border)}>
      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
        {title} ({members.length})
      </h4>
      {members.length === 0 ? (
        <p className="text-xs text-slate-400">None</p>
      ) : (
        <ul className="space-y-1.5 max-h-40 overflow-y-auto text-sm">
          {members.map((m) => (
            <li key={m.id}>
              <div className="font-medium">{m.name}</div>
              <div className="text-xs text-slate-500 truncate">{m.sub}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
