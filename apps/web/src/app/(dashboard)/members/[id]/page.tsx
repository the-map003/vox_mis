'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getMember,
  getMemberContributions,
  getMemberAttendance,
  deleteMember,
  permanentDeleteMember,
} from '@/services/members.service';
import { getApiErrorMessage } from '@/lib/apiErrors';
import { MEMBER_ARCHIVE_ROLES, MEMBER_MANAGE_ROLES, MEMBER_PERMANENT_DELETE_ROLES } from '@/lib/constants';
import { hasAppRole } from '@/lib/roles';
import { useAuthStore } from '@/store/authStore';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CardSkeleton } from '@/components/shared/LoadingSkeleton';
import { formatCurrency, formatDate, formatPercent } from '@/lib/formatters';
import { resolveUploadUrl } from '@/lib/uploadUrl';
import { VOICE_PART_LABELS, ROLE_LABELS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Edit, QrCode, ArrowLeft, Phone, Mail, MapPin, Briefcase, Heart, ShieldCheck, Trash2 } from 'lucide-react';

const tabs = ['Profile', 'Contributions', 'Attendance'] as const;
type Tab = (typeof tabs)[number];

export default function MemberDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const hydrated = useAuthStore((s) => s.hydrated);
  const canManage = hydrated && hasAppRole(role, MEMBER_MANAGE_ROLES);
  const canArchive = hydrated && hasAppRole(role, MEMBER_ARCHIVE_ROLES);
  const canPermanentDelete = hydrated && hasAppRole(role, MEMBER_PERMANENT_DELETE_ROLES);
  const [tab, setTab] = useState<Tab>('Profile');

  const archiveMutation = useMutation({
    mutationFn: () => deleteMember(params.id),
    onSuccess: () => {
      toast.success('Member archived (status set to Alumni)');
      queryClient.invalidateQueries({ queryKey: ['members'] });
      router.push('/members?status=ALUMNI');
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to archive member')),
  });

  const permanentDeleteMutation = useMutation({
    mutationFn: () => permanentDeleteMember(params.id),
    onSuccess: () => {
      toast.success('Member permanently deleted');
      queryClient.invalidateQueries({ queryKey: ['members'] });
      router.push('/members');
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to permanently delete member')),
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ['member', params.id],
    queryFn: () => getMember(params.id),
    enabled: !!params.id,
  });

  const { data: contribData } = useQuery({
    queryKey: ['member', params.id, 'contributions'],
    queryFn: () => getMemberContributions(params.id),
    enabled: !!params.id && tab === 'Contributions',
  });

  const { data: attendanceData } = useQuery({
    queryKey: ['member', params.id, 'attendance'],
    queryFn: () => getMemberAttendance(params.id),
    enabled: !!params.id && tab === 'Attendance',
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (isError || !data?.success || !data.data) {
    return (
      <div className="max-w-5xl">
        <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-4">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <div className="rounded-2xl border border-red-200 bg-red-50 dark:bg-red-900/10 p-8 text-center">
          <p className="text-red-600">Member not found.</p>
        </div>
      </div>
    );
  }

  const { member: m, summary } = data.data;
  const photoSrc = resolveUploadUrl(m.photoUrl);

  return (
    <div className="max-w-5xl space-y-6">
      <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back to Members
      </button>

      {/* Hero Card */}
      <div className="relative rounded-2xl overflow-hidden border border-[var(--border)]">
        <div className="h-32 bg-gradient-to-r from-[var(--primary-900)] via-[var(--primary-700)] to-[var(--accent-500)]" />
        <div className="relative bg-[var(--card)] px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-10">
            <div className="h-20 w-20 rounded-full border-4 border-[var(--card)] bg-[var(--accent-400)]/20 flex items-center justify-center text-2xl font-display font-bold text-[var(--accent-500)] shrink-0 overflow-hidden">
              {photoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoSrc} alt="" className="h-full w-full object-cover" />
              ) : (
                <>
                  {m.firstName[0]}
                  {m.lastName[0]}
                </>
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs text-slate-400 bg-slate-100 dark:bg-slate-800 rounded px-2 py-0.5">{m.memberNumber}</span>
                <StatusBadge status={m.status} />
                {m.voicePart && <StatusBadge status={m.voicePart} />}
              </div>
              <h2 className="font-display text-2xl lg:text-3xl mt-1">
                {m.firstName} {m.middleName ? `${m.middleName} ` : ''}{m.lastName}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Member since {formatDate(m.joinDate)}
                {m.department && ` · ${m.department.name}`}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              {canManage && (
                <Link
                  href={`/members/${m.id}/edit`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  <Edit className="h-4 w-4" /> Edit
                </Link>
              )}
              {canArchive && (
                <button
                  type="button"
                  disabled={archiveMutation.isPending || permanentDeleteMutation.isPending}
                  onClick={() => {
                    if (
                      !window.confirm(
                        `Archive ${m.firstName} ${m.lastName}? They stay in the database as Alumni (filter by Status → Alumni to find them).`,
                      )
                    ) {
                      return;
                    }
                    archiveMutation.mutate();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 px-3 py-2 text-sm text-amber-700 hover:bg-amber-50 dark:border-amber-900/50 dark:hover:bg-amber-500/10 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" /> Archive
                </button>
              )}
              {canPermanentDelete && (
                <button
                  type="button"
                  disabled={archiveMutation.isPending || permanentDeleteMutation.isPending}
                  onClick={() => {
                    const typed = window.prompt(
                      `PERMANENTLY delete ${m.firstName} ${m.lastName}?\n\nType member number "${m.memberNumber}" to confirm:`,
                    );
                    if (typed === null) return;
                    if (typed !== m.memberNumber) {
                      toast.error('Confirmation did not match — member was not deleted.');
                      return;
                    }
                    permanentDeleteMutation.mutate();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-500/10 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" /> Delete permanently
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-center">
          <div className="text-xs text-slate-500 mb-1">Contributions Paid</div>
          <div className="font-mono text-lg font-bold">{formatCurrency(summary.contributionsPaidTotal)}</div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-center">
          <div className="text-xs text-slate-500 mb-1">Attendance Rate</div>
          <div className="font-mono text-lg font-bold">{formatPercent(summary.attendanceRate)}</div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-center">
          <div className="text-xs text-slate-500 mb-1">Role</div>
          <div className="text-sm font-medium">{m.user?.role ? (ROLE_LABELS[m.user.role] ?? m.user.role) : '—'}</div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-center">
          <div className="text-xs text-slate-500 mb-1">Voice Part</div>
          <div className="text-sm font-medium">{m.voicePart ? (VOICE_PART_LABELS[m.voicePart] ?? m.voicePart) : '—'}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-[var(--border)]">
        <div className="flex gap-6">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'pb-3 text-sm font-medium border-b-2 transition-colors',
                tab === t
                  ? 'border-[var(--accent-400)] text-[var(--accent-500)]'
                  : 'border-transparent text-slate-500 hover:text-slate-700',
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {tab === 'Profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <InfoCard title="Personal Information">
            <InfoRow icon={<Briefcase className="h-4 w-4" />} label="Gender" value={m.gender ?? '—'} />
            <InfoRow label="Date of Birth" value={formatDate(m.dateOfBirth)} />
            <InfoRow icon={<Briefcase className="h-4 w-4" />} label="Occupation" value={m.occupation ?? '—'} />
            {m.skills.length > 0 && (
              <div className="mt-2">
                <span className="text-xs text-slate-500 block mb-1">Skills</span>
                <div className="flex flex-wrap gap-1">
                  {m.skills.map((s) => (
                    <span key={s} className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs">{s}</span>
                  ))}
                </div>
              </div>
            )}
          </InfoCard>

          <InfoCard title="Contact Information">
            <InfoRow icon={<Phone className="h-4 w-4" />} label="Phone" value={m.phone ?? '—'} />
            <InfoRow icon={<Phone className="h-4 w-4" />} label="WhatsApp" value={m.whatsappNumber ?? '—'} />
            <InfoRow icon={<Mail className="h-4 w-4" />} label="Email" value={m.email ?? m.user?.email ?? '—'} />
            <InfoRow icon={<MapPin className="h-4 w-4" />} label="Address" value={[m.address, m.city, m.country].filter(Boolean).join(', ') || '—'} />
          </InfoCard>

          <InfoCard title="Emergency Contact">
            <InfoRow label="Name" value={m.emergencyContactName ?? '—'} />
            <InfoRow icon={<Phone className="h-4 w-4" />} label="Phone" value={m.emergencyContactPhone ?? '—'} />
          </InfoCard>

          <InfoCard title="Sacraments">
            <InfoRow icon={<Heart className="h-4 w-4" />} label="Baptized" value={m.isBaptized ? 'Yes' : 'No'} />
            <InfoRow icon={<ShieldCheck className="h-4 w-4" />} label="Confirmed" value={m.isConfirmed ? 'Yes' : 'No'} />
          </InfoCard>

          {m.qrCodeUrl && (
            <InfoCard title="QR Code">
              <div className="flex justify-center">
                <img src={m.qrCodeUrl} alt="Member QR" className="h-32 w-32" />
              </div>
            </InfoCard>
          )}

          {m.notes && (
            <InfoCard title="Notes">
              <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{m.notes}</p>
            </InfoCard>
          )}
        </div>
      )}

      {tab === 'Contributions' && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          {!contribData?.data || (contribData.data as unknown[]).length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">No contributions recorded.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Type</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Period</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Amount</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Status</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Paid Date</th>
                  </tr>
                </thead>
                <tbody>
                  {(contribData.data as Array<{ id: string; contributionType?: { name: string }; periodMonth?: number; periodYear?: number; amount: string; status: string; paidDate?: string }>).map((c) => (
                    <tr key={c.id} className="border-b border-[var(--border)] last:border-0">
                      <td className="py-3 px-4">{c.contributionType?.name ?? '—'}</td>
                      <td className="py-3 px-4 font-mono text-xs">{c.periodMonth && c.periodYear ? `${String(c.periodMonth).padStart(2, '0')}/${c.periodYear}` : '—'}</td>
                      <td className="py-3 px-4 font-mono">{formatCurrency(c.amount)}</td>
                      <td className="py-3 px-4"><StatusBadge status={c.status} /></td>
                      <td className="py-3 px-4 text-slate-500">{formatDate(c.paidDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'Attendance' && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          {!attendanceData?.data || (attendanceData.data as unknown[]).length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">No attendance records.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Event</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Type</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Date</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(attendanceData.data as Array<{ id: string; event?: { title: string; type: string; eventDate: string }; present: boolean }>).map((a) => (
                    <tr key={a.id} className="border-b border-[var(--border)] last:border-0">
                      <td className="py-3 px-4">{a.event?.title ?? '—'}</td>
                      <td className="py-3 px-4">{a.event?.type ? <StatusBadge status={a.event.type} /> : '—'}</td>
                      <td className="py-3 px-4 text-slate-500">{formatDate(a.event?.eventDate)}</td>
                      <td className="py-3 px-4">
                        <span className={cn('inline-flex items-center gap-1 text-xs font-medium', a.present ? 'text-emerald-600' : 'text-red-500')}>
                          <span className={cn('h-2 w-2 rounded-full', a.present ? 'bg-emerald-500' : 'bg-red-500')} />
                          {a.present ? 'Present' : 'Absent'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
      <h3 className="text-sm font-semibold mb-3 text-slate-900 dark:text-slate-100">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      {icon && <span className="mt-0.5 text-slate-400">{icon}</span>}
      <div>
        <span className="text-xs text-slate-500 block">{label}</span>
        <span className="text-sm">{value}</span>
      </div>
    </div>
  );
}
