'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, CalendarDays, MapPin, Clock, Users,
  CheckCircle2, XCircle, Pencil, Save, FileSpreadsheet, UserPlus,
} from 'lucide-react';
import {
  getEvent,
  getEventAttendance,
  saveEventAttendance,
  updateEvent,
} from '@/services/events.service';
import { quickAddMemberAtEvent } from '@/services/attendance.service';
import { EventFormModal, eventToFormValues } from '@/components/events/EventFormModal';
import type { QuickAddMemberInput } from '@/components/attendance/QuickAddMemberModal';
import { QuickAddMemberModal } from '@/components/attendance/QuickAddMemberModal';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton, Skeleton } from '@/components/shared/LoadingSkeleton';
import { formatDateTime } from '@/lib/formatters';
import { exportEventToExcel } from '@/lib/exportEventReport';
import { getApiErrorMessage } from '@/lib/apiErrors';
import { ATTENDANCE_MANAGE_ROLES, EVENT_DELETE_ROLES } from '@/lib/constants';
import { MemberEventAvailability } from '@/components/events/MemberEventAvailability';
import { hasAppRole } from '@/lib/roles';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type AttendanceRecord = { present: boolean; notes: string };

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const hydrated = useAuthStore((s) => s.hydrated);
  const isMemberRole = hydrated && role === 'MEMBER';
  const canLeadEvent = hydrated && hasAppRole(role, EVENT_DELETE_ROLES);
  const canManageAttendance = hydrated && hasAppRole(role, ATTENDANCE_MANAGE_ROLES);
  const canViewAttendanceSheet = canManageAttendance || canLeadEvent;

  const [editingAttendance, setEditingAttendance] = useState(false);
  const [editingEvent, setEditingEvent] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [attendanceState, setAttendanceState] = useState<Record<string, AttendanceRecord>>({});
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  const { data: eventRes, isLoading: eventLoading } = useQuery({
    queryKey: ['event', id],
    queryFn: () => getEvent(id),
    enabled: !!id,
  });

  const { data: attendanceRes, isLoading: attendanceLoading } = useQuery({
    queryKey: ['event-attendance', id],
    queryFn: () => getEventAttendance(id),
    enabled: !!id && canViewAttendanceSheet,
  });

  const saveMut = useMutation({
    mutationFn: (records: { memberId: string; present: boolean; notes?: string }[]) =>
      saveEventAttendance(id, records),
    onSuccess: () => {
      toast.success('Attendance saved');
      setEditingAttendance(false);
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      queryClient.invalidateQueries({ queryKey: ['event-attendance', id] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to save attendance')),
  });

  const updateMut = useMutation({
    mutationFn: (body: Record<string, unknown>) => updateEvent(id, body),
    onSuccess: () => {
      toast.success('Event updated');
      setEditingEvent(false);
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['events-calendar'] });
      router.replace(`/events/${id}`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to update event')),
  });

  const quickAddMut = useMutation({
    mutationFn: (input: QuickAddMemberInput) => quickAddMemberAtEvent(id, input),
    onSuccess: (res) => {
      const member = res.data?.member;
      if (!member) return;
      toast.success(`${member.firstName} ${member.lastName} added to attendance`);
      setShowQuickAdd(false);
      setEditingAttendance(true);
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      queryClient.invalidateQueries({ queryKey: ['event-attendance', id] });
      setAttendanceState((prev) => ({
        ...prev,
        [member.id]: { present: res.data?.present ?? true, notes: '' },
      }));
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to add member')),
  });

  const event = eventRes?.data;
  const sheet = attendanceRes?.data?.sheet ?? [];

  useEffect(() => {
    if (searchParams.get('edit') === '1' && canLeadEvent && event) {
      setEditingEvent(true);
    }
  }, [searchParams, canLeadEvent, event]);

  function startEditingAttendance() {
    const initial: Record<string, AttendanceRecord> = {};
    for (const m of sheet) {
      initial[m.id] = {
        present: m.checkedAt != null ? (m.present ?? false) : false,
        notes: m.notes ?? m.availabilityNote ?? '',
      };
    }
    setAttendanceState(initial);
    setEditingAttendance(true);
  }

  function toggleMember(memberId: string) {
    setAttendanceState((prev) => {
      const member = sheet.find((m) => m.id === memberId);
      const current = prev[memberId] ?? {
        present: member?.checkedAt != null ? (member.present ?? false) : false,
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
  }

  function updateAbsenceReason(memberId: string, notes: string) {
    setAttendanceState((prev) => {
      const member = sheet.find((m) => m.id === memberId);
      const current = prev[memberId] ?? {
        present: false,
        notes: member?.notes ?? member?.availabilityNote ?? '',
      };
      return { ...prev, [memberId]: { ...current, present: false, notes } };
    });
  }

  function handleSaveAttendance() {
    const records = Object.entries(attendanceState).map(([memberId, record]) => ({
      memberId,
      present: record.present,
      notes: record.present ? undefined : record.notes.trim() || undefined,
    }));
    saveMut.mutate(records);
  }

  async function handleExport() {
    if (!event) return;
    setExporting(true);
    try {
      let exportSheet = sheet;
      if (!canViewAttendanceSheet || sheet.length === 0) {
        const res = await getEventAttendance(id);
        exportSheet = res.data?.sheet ?? [];
      }
      exportEventToExcel(event, exportSheet);
      toast.success('Event report downloaded');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to export event report'));
    } finally {
      setExporting(false);
    }
  }

  const sortedSheet = [...sheet].sort((a, b) => {
    const vpOrder = ['SOPRANO', 'MEZZO_SOPRANO', 'ALTO', 'TENOR', 'BARITONE', 'BASS'];
    const aIdx = vpOrder.indexOf(a.voicePart ?? '');
    const bIdx = vpOrder.indexOf(b.voicePart ?? '');
    if (aIdx !== bIdx) return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx);
    return `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`);
  });

  return (
    <div className="max-w-5xl space-y-6">
      <button
        type="button"
        onClick={() => router.push('/events')}
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Events
      </button>

      {eventLoading ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3">
          <Skeleton className="h-8 w-60" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-80" />
        </div>
      ) : event ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="font-display text-2xl font-semibold">{event.title}</h1>
                <StatusBadge status={event.type} />
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" />
                  {formatDateTime(event.eventDate)}
                  {event.endDate && ` – ${formatDateTime(event.endDate)}`}
                </span>
                {event.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    {event.location}
                  </span>
                )}
              </div>
              {event.description && (
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">{event.description}</p>
              )}
            </div>
            {canLeadEvent && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingEvent(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  <Pencil className="h-4 w-4" /> Edit Event
                </button>
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={exporting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  {exporting ? 'Exporting…' : 'Export Excel'}
                </button>
              </div>
            )}
          </div>

          {!isMemberRole && event.availabilitySummary && (
            <div className="mt-6 pt-6 border-t border-[var(--border)] space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Member availability (declared)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <SummaryCard icon={<Users className="h-5 w-5 text-blue-500" />} label="Active Members" value={event.availabilitySummary.totalMembers} />
                  <SummaryCard icon={<CheckCircle2 className="h-5 w-5 text-emerald-500" />} label="Available" value={event.availabilitySummary.available} />
                  <SummaryCard icon={<XCircle className="h-5 w-5 text-red-500" />} label="Unavailable" value={event.availabilitySummary.unavailable} />
                  <SummaryCard icon={<Clock className="h-5 w-5 text-amber-500" />} label="No Response" value={event.availabilitySummary.noResponse} />
                </div>
              </div>
              {(event.attendanceSummary.officialCount ?? 0) > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                    Official attendance (at event)
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <SummaryCard icon={<CheckCircle2 className="h-5 w-5 text-emerald-500" />} label="Present" value={event.attendanceSummary.present} />
                    <SummaryCard icon={<XCircle className="h-5 w-5 text-red-500" />} label="Absent" value={event.attendanceSummary.absent} />
                    <SummaryCard icon={<Users className="h-5 w-5 text-slate-400" />} label="Not Marked" value={event.attendanceSummary.pending} />
                    <SummaryCard icon={<Clock className="h-5 w-5 text-amber-500" />} label="Attendance Rate" value={`${event.attendanceSummary.rate}%`} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-center text-slate-500">
          Event not found.
        </div>
      )}

      {isMemberRole && event && (
        <MemberEventAvailability eventId={event.id} eventDate={event.eventDate} />
      )}

      {canViewAttendanceSheet ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
            <h2 className="font-semibold">Attendance Sheet</h2>
            {canManageAttendance && (
              !editingAttendance ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowQuickAdd(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                  >
                    <UserPlus className="h-3.5 w-3.5" /> Quick Add
                  </button>
                  <button
                    type="button"
                    onClick={startEditingAttendance}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit Attendance
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowQuickAdd(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                  >
                    <UserPlus className="h-3.5 w-3.5" /> Quick Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingAttendance(false)}
                    className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAttendance}
                    disabled={saveMut.isPending}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-400)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saveMut.isPending ? 'Saving…' : 'Save Attendance'}
                  </button>
                </div>
              )
            )}
          </div>

          {attendanceLoading ? (
            <div className="p-4">
              <TableSkeleton rows={8} cols={4} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider">Member</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden sm:table-cell">Voice Part</th>
                    <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider hidden md:table-cell">Declared</th>
                    <th className="text-center py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider w-28">At event</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500 text-xs uppercase tracking-wider min-w-[200px]">Absence Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedSheet.map((m) => {
                    const record = editingAttendance
                      ? (attendanceState[m.id] ?? {
                          present: m.checkedAt != null ? (m.present ?? false) : false,
                          notes: m.notes ?? m.availabilityNote ?? '',
                        })
                      : {
                          present: m.present ?? false,
                          notes: m.notes ?? m.availabilityNote ?? '',
                        };
                    const isPresent = editingAttendance ? record.present : m.present;
                    const officialStatus = m.checkedAt != null ? isPresent : null;
                    return (
                      <tr key={m.id} className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/50 dark:hover:bg-white/[.02] transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-medium">{m.firstName} {m.lastName}</div>
                          <div className="text-xs text-slate-400 font-mono">{m.memberNumber}</div>
                        </td>
                        <td className="py-3 px-4 hidden sm:table-cell">
                          {m.voicePart ? (
                            <StatusBadge status={m.voicePart} />
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center hidden md:table-cell">
                          {m.willAttend === true && (
                            <span className="text-xs font-medium text-emerald-600">Available</span>
                          )}
                          {m.willAttend === false && (
                            <span className="text-xs font-medium text-red-600" title={m.availabilityNote ?? undefined}>
                              Unavailable{m.availabilityNote ? ` · ${m.availabilityNote}` : ''}
                            </span>
                          )}
                          {m.willAttend == null && <span className="text-xs text-slate-400">—</span>}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {editingAttendance && canManageAttendance ? (
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={record.present}
                                onChange={() => toggleMember(m.id)}
                                className="h-4 w-4 rounded border-slate-300 text-[var(--accent-400)] focus:ring-[var(--accent-400)]"
                              />
                              <span className="text-xs">{record.present ? 'Present' : 'Absent'}</span>
                            </label>
                          ) : (
                            <AttendanceDot present={officialStatus} pendingLabel={m.willAttend === true ? 'Awaiting check-in' : undefined} />
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {editingAttendance && canManageAttendance && !record.present ? (
                            <textarea
                              value={record.notes}
                              onChange={(e) => updateAbsenceReason(m.id, e.target.value)}
                              rows={2}
                              maxLength={500}
                              placeholder="Reason for absence (optional)"
                              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                            />
                          ) : officialStatus === false ? (
                            <span className="text-xs text-slate-600 dark:text-slate-400">
                              {record.notes.trim() || 'None'}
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
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-sm text-slate-500">
          Attendance summary is shown above. Contact a secretary or trainer for the full attendance sheet.
        </div>
      )}

      {event && (
        <EventFormModal
          mode="edit"
          open={editingEvent}
          initial={eventToFormValues(event)}
          submitting={updateMut.isPending}
          onClose={() => {
            setEditingEvent(false);
            if (searchParams.get('edit') === '1') router.replace(`/events/${id}`);
          }}
          onSubmit={(body) => updateMut.mutate(body)}
        />
      )}

      <QuickAddMemberModal
        open={showQuickAdd}
        submitting={quickAddMut.isPending}
        onClose={() => setShowQuickAdd(false)}
        onSubmit={(input) => quickAddMut.mutate(input)}
      />
    </div>
  );
}

function SummaryCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="rounded-lg bg-slate-50 p-2 dark:bg-white/5">{icon}</div>
      <div>
        <div className="text-xs text-slate-500">{label}</div>
        <div className="text-lg font-semibold">{value}</div>
      </div>
    </div>
  );
}

function AttendanceDot({
  present,
  pendingLabel,
}: {
  present: boolean | null;
  pendingLabel?: string;
}) {
  if (present === null) {
    return (
      <span className="text-xs text-slate-400">
        {pendingLabel ?? 'Not marked'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className={cn('h-2.5 w-2.5 rounded-full', present ? 'bg-emerald-500' : 'bg-red-500')} />
      {present ? 'Present' : 'Absent'}
    </span>
  );
}
