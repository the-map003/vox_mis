'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import { createMember, listDepartments, uploadMemberPhoto } from '@/services/members.service';
import { MemberPhotoField } from '@/components/members/MemberPhotoField';
import { getApiErrorMessage } from '@/lib/apiErrors';
import { PageHeader } from '@/components/shared/PageHeader';
import { VOICE_PARTS, VOICE_PART_LABELS, SYSTEM_ROLES, ROLE_LABELS, MEMBER_STATUSES } from '@/lib/constants';
import { cn } from '@/lib/utils';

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
  joinDate: string;
  status: string;
  isBaptized: boolean;
  isConfirmed: boolean;
  emergencyContactName: string;
  emergencyContactPhone: string;
  notes: string;
  accountEmail: string;
  role: string;
  tempPassword: string;
};

const formSteps = [
  {
    title: 'Personal',
    description: 'Photo, legal name, gender, date of birth, occupation, and baptism / confirmation status.',
  },
  {
    title: 'Contact',
    description: 'Phone numbers, email, home address, and an emergency contact person.',
  },
  {
    title: 'Choir',
    description: 'Voice part, department, join date, membership status, and internal notes.',
  },
  {
    title: 'Account',
    description: 'Login email, system role, and temporary password for accessing this MIS.',
  },
] as const;

export default function NewMemberPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const { register, handleSubmit, formState: { errors }, trigger, watch } = useForm<FormValues>({
    defaultValues: {
      country: 'Rwanda',
      city: 'Kigali',
      status: 'ACTIVE',
      role: 'MEMBER',
      tempPassword: 'Member@123!',
      isBaptized: false,
      isConfirmed: false,
    },
  });

  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: listDepartments,
    retry: false,
  });

  async function nextStep() {
    const fieldGroups: Record<number, (keyof FormValues)[]> = {
      0: ['firstName', 'lastName'],
      1: [],
      2: [],
      3: ['accountEmail', 'tempPassword'],
    };
    const valid = await trigger(fieldGroups[step]);
    if (valid) setStep(Math.min(step + 1, formSteps.length - 1));
  }

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        firstName: values.firstName,
        lastName: values.lastName,
        accountEmail: values.accountEmail,
        role: values.role,
        tempPassword: values.tempPassword,
        skills: [],
        status: values.status || 'ACTIVE',
      };
      if (values.middleName) body.middleName = values.middleName;
      if (values.gender) body.gender = values.gender;
      if (values.dateOfBirth) body.dateOfBirth = new Date(values.dateOfBirth).toISOString();
      if (values.phone) body.phone = values.phone;
      if (values.whatsappNumber) body.whatsappNumber = values.whatsappNumber;
      if (values.alternatePhone) body.alternatePhone = values.alternatePhone;
      if (values.email) body.email = values.email;
      if (values.address) body.address = values.address;
      if (values.city) body.city = values.city;
      if (values.country) body.country = values.country;
      if (values.occupation) body.occupation = values.occupation;
      if (values.voicePart) body.voicePart = values.voicePart;
      if (values.departmentId) body.departmentId = values.departmentId;
      if (values.joinDate) body.joinDate = new Date(values.joinDate).toISOString();
      if (values.isBaptized) body.isBaptized = true;
      if (values.isConfirmed) body.isConfirmed = true;
      if (values.emergencyContactName) body.emergencyContactName = values.emergencyContactName;
      if (values.emergencyContactPhone) body.emergencyContactPhone = values.emergencyContactPhone;
      if (values.notes) body.notes = values.notes;

      const res = await createMember(body);
      const memberId = res.data?.member?.id;

      if (photoFile && memberId) {
        try {
          await uploadMemberPhoto(memberId, photoFile);
        } catch (photoErr) {
          toast.error(getApiErrorMessage(photoErr, 'Member created but photo upload failed'));
          router.push(`/members/${memberId}/edit`);
          return;
        }
      }

      toast.success('Member created successfully');
      router.push(memberId ? `/members/${memberId}` : '/members');
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to create member'));
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls = 'mt-1 w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40';
  const labelCls = 'text-xs font-medium text-slate-600 dark:text-slate-400';

  return (
    <div className="max-w-2xl space-y-6">
      <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <PageHeader
        title="Add Member"
        description="Complete each step — personal details, contact info, choir placement, then the login account."
      />

      <div className="space-y-3">
        <div className="flex gap-2">
          {formSteps.map((s, i) => (
            <button
              key={s.title}
              type="button"
              onClick={() => i < step && setStep(i)}
              className={cn(
                'flex-1 py-2 px-1 text-xs font-medium rounded-lg transition-colors',
                i === step
                  ? 'bg-[var(--accent-400)] text-white'
                  : i < step
                    ? 'bg-[var(--accent-400)]/20 text-[var(--accent-500)] cursor-pointer'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400',
              )}
            >
              <span className="block sm:hidden">{i + 1}</span>
              <span className="hidden sm:block">{s.title}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-3">
          <span className="font-medium text-slate-700 dark:text-slate-200">
            Step {step + 1} — {formSteps[step]?.title ?? 'Details'}:{' '}
          </span>
          {formSteps[step]?.description}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4">
        {step === 0 && (
          <>
            <MemberPhotoField onFileChange={setPhotoFile} disabled={submitting} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className={labelCls}>First name *</span>
                <input {...register('firstName', { required: 'Required' })} className={cn(inputCls, errors.firstName && 'border-red-400')} />
                {errors.firstName && <span className="text-xs text-red-500">{errors.firstName.message}</span>}
              </label>
              <label className="block">
                <span className={labelCls}>Last name *</span>
                <input {...register('lastName', { required: 'Required' })} className={cn(inputCls, errors.lastName && 'border-red-400')} />
                {errors.lastName && <span className="text-xs text-red-500">{errors.lastName.message}</span>}
              </label>
            </div>
            <label className="block">
              <span className={labelCls}>Middle name</span>
              <input {...register('middleName')} className={inputCls} />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            </div>
            <label className="block">
              <span className={labelCls}>Occupation</span>
              <input {...register('occupation')} className={inputCls} />
            </label>
            <div className="flex items-center gap-6 mt-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...register('isBaptized')} className="rounded" />
                Baptized
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...register('isConfirmed')} className="rounded" />
                Confirmed
              </label>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className={labelCls}>Phone</span>
                <input {...register('phone')} placeholder="+250 7..." className={inputCls} />
              </label>
              <label className="block">
                <span className={labelCls}>WhatsApp</span>
                <input {...register('whatsappNumber')} className={inputCls} />
              </label>
            </div>
            <label className="block">
              <span className={labelCls}>Email</span>
              <input type="email" {...register('email')} className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>Address</span>
              <input {...register('address')} className={inputCls} />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className={labelCls}>City</span>
                <input {...register('city')} className={inputCls} />
              </label>
              <label className="block">
                <span className={labelCls}>Country</span>
                <input {...register('country')} className={inputCls} />
              </label>
            </div>
            <div className="border-t border-[var(--border)] pt-4 mt-4">
              <h4 className="text-sm font-semibold mb-3">Emergency Contact</h4>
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
            </div>
          </>
        )}

        {step === 2 && (
          <>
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
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className={labelCls}>Join date</span>
                <input type="date" {...register('joinDate')} className={inputCls} />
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
            <label className="block">
              <span className={labelCls}>Notes</span>
              <textarea {...register('notes')} rows={3} className={inputCls} />
            </label>
          </>
        )}

        {step === 3 && (
          <>
            <label className="block">
              <span className={labelCls}>Account email *</span>
              <input
                type="email"
                {...register('accountEmail', { required: 'Required' })}
                className={cn(inputCls, errors.accountEmail && 'border-red-400')}
              />
              {errors.accountEmail && <span className="text-xs text-red-500">{errors.accountEmail.message}</span>}
            </label>
            <label className="block">
              <span className={labelCls}>System role</span>
              <select {...register('role')} className={inputCls}>
                {SYSTEM_ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelCls}>Temporary password *</span>
              <input
                {...register('tempPassword', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })}
                className={cn(inputCls, errors.tempPassword && 'border-red-400')}
              />
              {errors.tempPassword && <span className="text-xs text-red-500">{errors.tempPassword.message}</span>}
            </label>
          </>
        )}

        <div className="flex justify-between pt-4 border-t border-[var(--border)]">
          {step > 0 ? (
            <button type="button" onClick={() => setStep(step - 1)} className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5">
              Back
            </button>
          ) : (
            <div />
          )}
          {step < formSteps.length - 1 ? (
            <button type="button" onClick={nextStep} className="rounded-lg bg-[var(--accent-400)] px-6 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)]">
              Next
            </button>
          ) : (
            <button type="submit" disabled={submitting} className="rounded-lg bg-[var(--accent-400)] px-6 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50">
              {submitting ? 'Creating…' : 'Create Member'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
