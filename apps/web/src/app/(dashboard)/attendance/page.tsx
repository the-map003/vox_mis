'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users, CheckCircle2, XCircle, BarChart3, ClipboardList,
  Save, Percent, UserPlus,
} from 'lucide-react';
import { listEvents, getEventAttendance, saveEventAttendance, getAttendanceReport } from '@/services/events.service';
import type { AttendanceSheetMember } from '@/services/events.service';
import { quickAddMemberAtEvent } from '@/services/attendance.service';
import type { QuickAddMemberInput } from '@/components/attendance/QuickAddMemberModal';
import { QuickAddMemberModal } from '@/components/attendance/QuickAddMemberModal';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton } from '@/components/shared/LoadingSkeleton';
import { formatDate } from '@/lib/formatters';
import { EVENT_TYPES, ATTENDANCE_MANAGE_ROLES, hasRole } from '@/lib/constants';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type AttendanceRecord = { present: boolean; notes: string };

function memberRecord(
  m: AttendanceSheetMember,
  state: Record<string, AttendanceRecord>,
  dirty: boolean,
): AttendanceRecord {
  const stored = state[m.id];
  if (dirty && stored) return stored;
  return {
    present: m.present ?? false,
    notes: m.notes ?? m.availabilityNote ?? '',
  };
}

export default function AttendancePage() {
  const queryClient = useQueryClient();
  const userRole = useAuthStore((s) => s.user?.role);
  const canManageAttendance = hasRole(userRole, ATTENDANCE_MANAGE_ROLES);
  const [tab, setTab] = useState<'take' | 'reports'>('take');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [attendanceState, setAttendanceState] = useState<Record<string, AttendanceRecord>>({});
  const [dirty, setDirty] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  // Report filters
  const [reportType, setReportType] = useState('');
  const [reportFrom, setReportFrom] = useState('');
  const [reportTo, setReportTo] = useState('');

  const { data: eventsData } = useQuery({
    queryKey: ['events', { page: 1, pageSize: 50 }],
    queryFn: () => listEvents({ page: 1, pageSize: 50 }),
  });

  const { data: attendanceRes, isLoading: attendanceLoading } = useQuery({
    queryKey: ['event-attendance', selectedEventId],
    queryFn: () => getEventAttendance(selectedEventId),
    enabled: !!selectedEventId && tab === 'take' && canManageAttendance,
  });

  const { data: reportRes, isLoading: reportLoading } = useQuery({
    queryKey: ['attendance-report', reportType, reportFrom, reportTo],
    queryFn: () => getAttendanceReport({
      ...(reportType ? { eventType: reportType } : {}),
      ...(reportFrom ? { dateFrom: reportFrom } : {}),
      ...(reportTo ? { dateTo: reportTo } : {}),
    }),
    enabled: tab === 'reports',
  });

  const saveMut = useMutation({
    mutationFn: () => {
      const records = Object.entries(attendanceState).map(([memberId, record]) => ({
        memberId,
        present: record.present,
        notes: record.present ? undefined : record.notes.trim() || undefined,
      }));
      return saveEventAttendance(selectedEventId, records);
    },
    onSuccess: () => {
      toast.success('Attendance saved');
      setDirty(false);
      queryClient.invalidateQueries({ queryKey: ['event-attendance', selectedEventId] });
    },
    onError: () => toast.error('Failed to save attendance'),
  });

  const quickAddMut = useMutation({
    mutationFn: (input: QuickAddMemberInput) =>
      quickAddMemberAtEvent(selectedEventId, input),
    onSuccess: (res) => {
      const member = res.data?.member;
      if (!member) return;
      toast.success(`${member.firstName} ${member.lastName} added to attendance`);
      setShowQuickAdd(false);
      queryClient.invalidateQueries({ queryKey: ['event-attendance', selectedEventId] });
      setAttendanceState((prev) => ({
        ...prev,
        [member.id]: { present: res.data?.present ?? true, notes: '' },
      }));
      setDirty(true);
    },
    onError: () => toast.error('Failed to add member'),
  });

  const recentEvents = eventsData?.data ?? [];
  const sheet: AttendanceSheetMember[] = attendanceRes?.data?.sheet ?? [];

  const sortedSheet = [...sheet].sort((a, b) => {
    const vpOrder = ['SOPRANO', 'MEZZO_SOPRANO', 'ALTO', 'TENOR', 'BARITONE', 'BASS'];
    const aIdx = vpOrder.indexOf(a.voicePart ?? '');
    const bIdx = vpOrder.indexOf(b.voicePart ?? '');
    if (aIdx !== bIdx) return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx);
    return `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`);
  });

  function handleSelectEvent(eventId: string) {
    setSelectedEventId(eventId);
    setDirty(false);
    setAttendanceState({});
  }

  function initializeSheet() {
    const initial: Record<string, AttendanceRecord> = {};
    for (const m of sheet) {
      initial[m.id] = {
        present: m.present ?? false,
        notes: m.notes ?? m.availabilityNote ?? '',
      };
    }
    setAttendanceState(initial);
    setDirty(true);
  }

  function toggleMember(memberId: string) {
    if (!dirty) initializeSheet();
    setAttendanceState((prev) => {
      const member = sheet.find((m) => m.id === memberId);
      const current = prev[memberId] ?? {
        present: member?.present ?? false,
        notes: member?.notes ?? member?.availabilityNote ?? '',
      };
      const present = !current.present;
      return {
        ...prev,
        [memberId]: {
          present,
          notes: present ? '' : current.notes || member?.availabilityNote || '',
        },
      };
    });
    setDirty(true);
  }

  function updateAbsenceReason(memberId: string, notes: string) {
    if (!dirty) initializeSheet();
    setAttendanceState((prev) => {
      const member = sheet.find((m) => m.id === memberId);
      const current = prev[memberId] ?? {
        present: member?.present ?? false,
        notes: member?.notes ?? member?.availabilityNote ?? '',
      };
      return { ...prev, [memberId]: { ...current, present: false, notes } };
    });
    setDirty(true);
  }

  function toggleAll(present: boolean) {
    const state: Record<string, AttendanceRecord> = {};
    for (const m of sheet) {
      state[m.id] = {
        present,
        notes: present ? '' : (m.notes ?? m.availabilityNote ?? ''),
      };
    }
    setAttendanceState(state);
    setDirty(true);
  }

  const presentCount = dirty
    ? Object.values(attendanceState).filter((r) => r.present).length
    : sheet.filter((m) => m.present === true).length;
  const totalCount = sheet.length;
  const absentCount = totalCount - presentCount;
  const rate = totalCount === 0 ? 0 : Math.round((presentCount / totalCount) * 100);

  const report = reportRes?.data;

  if (!canManageAttendance) {
    return (
      <div className="max-w-7xl space-y-6">
        <PageHeader
          title="Attendance"
          description="Take attendance for events and view reports."
        />
        <EmptyState
          title="Attendance access required"
          description="Your role can view event summaries on the Events page. Contact a secretary or trainer for attendance management."
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader
        title="Attendance"
        description="Take attendance for events and view reports."
      />

      {/* Tab Toggle */}
      <div className="inline-flex rounded-lg border border-[var(--border)] p-0.5">
        <button
          onClick={() => setTab('take')}
          className={cn(
            'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
            tab === 'take' ? 'bg-[var(--accent-400)] text-white' : 'text-slate-500 hover:text-slate-700',
          )}
        >
          <ClipboardList className="h-3.5 w-3.5" /> Take Attendance
        </button>
        <button
          onClick={() => setTab('reports')}
          className={cn(
            'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
            tab === 'reports' ? 'bg-[var(--accent-400)] text-white' : 'text-slate-500 hover:text-slate-700',
          )}
        >
          <BarChart3 className="h-3.5 w-3.5" /> Reports
        </button>
      </div>

      {/* Take Attendance Tab */}
      {tab === 'take' && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedEventId}
              onChange={(e) => handleSelectEvent(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none min-w-[280px]"
            >
              <option value="">Select an event…</option>
              {recentEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} — {formatDate(ev.eventDate)}
                </option>
              ))}
            </select>
            {selectedEventId && (
              <button
                type="button"
                onClick={() => setShowQuickAdd(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
              >
                <UserPlus className="h-4 w-4" />
                Quick Add Member
              </button>
            )}
          </div>

          {!selectedEventId ? (
            <EmptyState
              icon={<ClipboardList className="h-8 w-8 text-slate-400" />}
              title="Select an event"
              description="Choose an event from the dropdown above to view or record attendance."
            />
          ) : attendanceLoading ? (
            <TableSkeleton rows={10} cols={3} />
          ) : sheet.length === 0 ? (
            <EmptyState
              title="No members found"
              description="There are no active members to record attendance for. You can quickly register someone who showed up."
              action={
                <button
                  type="button"
                  onClick={() => setShowQuickAdd(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)]"
                >
                  <UserPlus className="h-4 w-4" />
                  Quick Add Member
                </button>
              }
            />
          ) : (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatCard icon={<Users className="h-5 w-5 text-blue-500" />} label="Total Members" value={totalCount} />
                <StatCard icon={<CheckCircle2 className="h-5 w-5 text-emerald-500" />} label="Present" value={presentCount} />
                <StatCard icon={<XCircle className="h-5 w-5 text-red-500" />} label="Absent" value={absentCount} />
                <StatCard icon={<Percent className="h-5 w-5 text-amber-500" />} label="Rate" value={`${rate}%`} />
              </div>

              {/* Quick actions */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggleAll(true)}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  Mark All Present
                </button>
                <button
                  onClick={() => toggleAll(false)}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  Mark All Absent
                </button>
                <button
                  type="button"
                  onClick={() => setShowQuickAdd(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Quick Add Member
                </button>
                {dirty && (
                  <button
                    onClick={() => saveMut.mutate()}
                    disabled={saveMut.isPending}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-400)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saveMut.isPending ? 'Saving…' : 'Save Attendance'}
                  </button>
                )}
              </div>

              {/* Attendance Table */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                        <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Member</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden sm:table-cell">Voice Part</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider w-32">Present</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider min-w-[200px]">Absence Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedSheet.map((m) => {
                        const record = memberRecord(m, attendanceState, dirty);
                        const isPresent = record.present;
                        const isEditing = dirty;
                        return (
                          <tr key={m.id} className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/50 dark:hover:bg-white/[.02] transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-medium">{m.firstName} {m.lastName}</div>
                              <div className="text-xs text-slate-400 font-mono">{m.memberNumber}</div>
                            </td>
                            <td className="py-3 px-4 hidden sm:table-cell">
                              {m.voicePart ? <StatusBadge status={m.voicePart} /> : <span className="text-slate-400">—</span>}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <label className="inline-flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={isPresent}
                                  onChange={() => toggleMember(m.id)}
                                  className="h-4 w-4 rounded border-slate-300 text-[var(--accent-400)] focus:ring-[var(--accent-400)]"
                                />
                              </label>
                            </td>
                            <td className="py-3 px-4">
                              {!isPresent && isEditing ? (
                                <textarea
                                  value={record.notes}
                                  onChange={(e) => updateAbsenceReason(m.id, e.target.value)}
                                  rows={2}
                                  maxLength={500}
                                  placeholder="Reason for absence (optional)"
                                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                                />
                              ) : !isPresent && m.checkedAt != null ? (
                                <span className="text-xs text-slate-600 dark:text-slate-400">
                                  {record.notes.trim() || 'None'}
                                </span>
                              ) : !isPresent && m.availabilityNote && !m.checkedAt ? (
                                <span className="text-xs text-slate-400 italic" title="Declared before event">
                                  {m.availabilityNote}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Reports Tab */}
      {tab === 'reports' && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none"
            >
              <option value="">All Event Types</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>
              ))}
            </select>
            <input
              type="date"
              value={reportFrom}
              onChange={(e) => setReportFrom(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
            <input
              type="date"
              value={reportTo}
              onChange={(e) => setReportTo(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
          </div>

          {reportLoading ? (
            <TableSkeleton rows={6} cols={5} />
          ) : !report ? (
            <EmptyState title="No report data" description="No attendance data found for the selected filters." />
          ) : (
            <div className="space-y-6">
              {/* Per-event breakdown */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
                <div className="px-5 py-4 border-b border-[var(--border)]">
                  <h3 className="font-semibold">By Event ({report.totalEvents} events)</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                        <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Event</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Type</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden sm:table-cell">Date</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Present</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Total</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.perEvent.map((ev) => (
                        <tr key={ev.id} className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/50 dark:hover:bg-white/[.02]">
                          <td className="py-3 px-4 font-medium">{ev.title}</td>
                          <td className="py-3 px-4"><StatusBadge status={ev.type} /></td>
                          <td className="py-3 px-4 hidden sm:table-cell text-slate-500">{formatDate(ev.eventDate)}</td>
                          <td className="py-3 px-4 text-center text-emerald-600 font-medium">{ev.present}</td>
                          <td className="py-3 px-4 text-center">{ev.total}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={cn('font-medium', ev.rate >= 75 ? 'text-emerald-600' : ev.rate >= 50 ? 'text-amber-600' : 'text-red-600')}>
                              {ev.rate}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Per voice-part breakdown */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
                <div className="px-5 py-4 border-b border-[var(--border)]">
                  <h3 className="font-semibold">By Voice Part</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                        <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Voice Part</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Present</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Absent</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Total</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.perVoicePart.map((vp) => (
                        <tr key={vp.voicePart} className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/50 dark:hover:bg-white/[.02]">
                          <td className="py-3 px-4">
                            <StatusBadge status={vp.voicePart} />
                          </td>
                          <td className="py-3 px-4 text-center text-emerald-600 font-medium">{vp.present}</td>
                          <td className="py-3 px-4 text-center text-red-600">{vp.absent}</td>
                          <td className="py-3 px-4 text-center">{vp.total}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={cn('font-medium', vp.rate >= 75 ? 'text-emerald-600' : vp.rate >= 50 ? 'text-amber-600' : 'text-red-600')}>
                              {vp.rate}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Per-member breakdown */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
                <div className="px-5 py-4 border-b border-[var(--border)]">
                  <h3 className="font-semibold">By Member</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                        <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Member</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden sm:table-cell">Voice Part</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Present</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Absent</th>
                        <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.perMember.map((m) => (
                        <tr key={m.id} className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/50 dark:hover:bg-white/[.02]">
                          <td className="py-3 px-4 font-medium">{m.firstName} {m.lastName}</td>
                          <td className="py-3 px-4 hidden sm:table-cell">
                            {m.voicePart ? <StatusBadge status={m.voicePart} /> : <span className="text-slate-400">—</span>}
                          </td>
                          <td className="py-3 px-4 text-center text-emerald-600 font-medium">{m.present}</td>
                          <td className="py-3 px-4 text-center text-red-600">{m.absent}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={cn('font-medium', m.rate >= 75 ? 'text-emerald-600' : m.rate >= 50 ? 'text-amber-600' : 'text-red-600')}>
                              {m.rate}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <QuickAddMemberModal
        open={showQuickAdd && !!selectedEventId}
        submitting={quickAddMut.isPending}
        onClose={() => setShowQuickAdd(false)}
        onSubmit={(input) => quickAddMut.mutate(input)}
      />
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 flex items-center gap-3">
      <div className="rounded-lg bg-slate-50 p-2 dark:bg-white/5">{icon}</div>
      <div>
        <div className="text-xs text-slate-500">{label}</div>
        <div className="text-lg font-semibold">{value}</div>
      </div>
    </div>
  );
}
