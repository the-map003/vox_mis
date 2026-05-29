'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import {
  getMember,
  updateMember,
  listDepartments,
  uploadMemberPhoto,
  deleteMemberPhoto,
} from '@/services/members.service';
import { MemberPhotoField } from '@/components/members/MemberPhotoField';
import { PageHeader } from '@/components/shared/PageHeader';
import { CardSkeleton } from '@/components/shared/LoadingSkeleton';
import { VOICE_PARTS, VOICE_PART_LABELS, MEMBER_STATUSES, DEPARTMENT_READ_ROLES } from '@/lib/constants';
import { buildMemberUpdateBody } from '@/lib/memberFormPayload';
import { getApiErrorMessage } from '@/lib/apiErrors';
import { hasAppRole } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

type FormValues = {
  firstName: string;
  lastName: string;
  middleName: string;
  gender: string;
  dateOfBirth: string;
  phone: string;
  whatsappNumber: string;
  alternatePhone: string;
  email: string;
  address: string;
  city: string;
  country: string;
  occupation: string;
  voicePart: string;
  departmentId: string;
  status: string;
  isBaptized: boolean;
  isConfirmed: boolean;
  emergencyContactName: string;
  emergencyContactPhone: string;
  notes: string;
};

export default function EditMemberPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['member', params.id],
    queryFn: () => getMember(params.id),
    enabled: !!params.id,
  });

  const role = useAuthStore((s) => s.user?.role);
  const hydrated = useAuthStore((s) => s.hydrated);

  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: listDepartments,
    enabled: hydrated && hasAppRole(role, DEPARTMENT_READ_ROLES),
    retry: false,
  });

  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<FormValues>();

  useEffect(() => {
    if (data?.data?.member) {
      const m = data.data.member;
      reset({
        firstName: m.firstName,
        lastName: m.lastName,
        middleName: m.middleName ?? '',
        gender: m.gender ?? '',
        dateOfBirth: m.dateOfBirth ? m.dateOfBirth.slice(0, 10) : '',
        phone: m.phone ?? '',
        whatsappNumber: m.whatsappNumber ?? '',
        alternatePhone: m.alternatePhone ?? '',
        email: m.email ?? '',
        address: m.address ?? '',
        city: m.city ?? '',
        country: m.country ?? '',
        occupation: m.occupation ?? '',
        voicePart: m.voicePart ?? '',
        departmentId: m.departmentId ?? '',
        status: m.status,
        isBaptized: m.isBaptized,
        isConfirmed: m.isConfirmed,
        emergencyContactName: m.emergencyContactName ?? '',
        emergencyContactPhone: m.emergencyContactPhone ?? '',
        notes: m.notes ?? '',
      });
    }
  }, [data, reset]);

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      const body = buildMemberUpdateBody(values);
      await updateMember(params.id, body);
      if (removePhoto && !photoFile) {
        await deleteMemberPhoto(params.id);
      } else if (photoFile) {
        await uploadMemberPhoto(params.id, photoFile);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['member', params.id] }),
        queryClient.invalidateQueries({ queryKey: ['members'] }),
      ]);
      toast.success('Member updated');
      router.push(`/members/${params.id}`);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to update member'));
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading) return <CardSkeleton />;

  const inputCls = 'mt-1 w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40';
  const labelCls = 'text-xs font-medium text-slate-600 dark:text-slate-400';

  return (
    <div className="max-w-2xl space-y-6">
      <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <PageHeader title="Edit Member" description={`Editing ${data?.data?.member?.firstName ?? ''} ${data?.data?.member?.lastName ?? ''}`} />

      <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-6">
        <section>
          <h3 className="text-sm font-semibold mb-3">Personal Information</h3>
          <MemberPhotoField
            existingPhotoUrl={removePhoto ? null : data?.data?.member?.photoUrl}
            onFileChange={(file) => {
              setPhotoFile(file);
              if (file) setRemovePhoto(false);
            }}
            onRemoveExisting={() => setRemovePhoto(true)}
            disabled={submitting}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <label className="block">
              <span className={labelCls}>First name</span>
              <input {...register('firstName', { required: true })} className={cn(inputCls, errors.firstName && 'border-red-400')} />
            </label>
            <label className="block">
              <span className={labelCls}>Last name</span>
              <input {...register('lastName', { required: true })} className={cn(inputCls, errors.lastName && 'border-red-400')} />
            </label>
            <label className="block">
              <span className={labelCls}>Middle name</span>
              <input {...register('middleName')} className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>Gender</span>
              <select {...register('gender')} className={inputCls}>
                <option value="">Select…</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
            <label className="block">
              <span className={labelCls}>Date of birth</span>
              <input type="date" {...register('dateOfBirth')} className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>Occupation</span>
              <input {...register('occupation')} className={inputCls} />
            </label>
          </div>
          <div className="flex items-center gap-6 mt-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('isBaptized')} className="rounded" /> Baptized
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('isConfirmed')} className="rounded" /> Confirmed
            </label>
          </div>
        </section>

        <section>
          <h3 className="text-sm font-semibold mb-3">Contact Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className={labelCls}>Phone</span>
              <input {...register('phone')} className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>WhatsApp</span>
              <input {...register('whatsappNumber')} className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>Email</span>
              <input type="email" {...register('email')} className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>Address</span>
              <input {...register('address')} className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>City</span>
              <input {...register('city')} className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>Country</span>
              <input {...register('country')} className={inputCls} />
            </label>
          </div>
        </section>

        <section>
          <h3 className="text-sm font-semibold mb-3">Choir Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className={labelCls}>Voice part</span>
              <select {...register('voicePart')} className={inputCls}>
                <option value="">Select…</option>
                {VOICE_PARTS.map((v) => (
                  <option key={v} value={v}>{VOICE_PART_LABELS[v]}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelCls}>Department</span>
              <select {...register('departmentId')} className={inputCls}>
                <option value="">Select…</option>
                {(departments?.data ?? []).map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelCls}>Status</span>
              <select {...register('status')} className={inputCls}>
                {MEMBER_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section>
          <h3 className="text-sm font-semibold mb-3">Emergency Contact</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className={labelCls}>Name</span>
              <input {...register('emergencyContactName')} className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>Phone</span>
              <input {...register('emergencyContactPhone')} className={inputCls} />
            </label>
          </div>
        </section>

        <section>
          <label className="block">
            <span className={labelCls}>Notes</span>
            <textarea {...register('notes')} rows={3} className={inputCls} />
          </label>
        </section>

        <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border)]">
          <button type="button" onClick={() => router.back()} className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || (!isDirty && !photoFile && !removePhoto)}
            className="rounded-lg bg-[var(--accent-400)] px-6 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
          >
            {submitting ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
