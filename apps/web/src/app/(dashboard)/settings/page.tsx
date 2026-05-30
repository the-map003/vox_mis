'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  Save,
  UserPlus,
  Shield,
  X,
  Search,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton } from '@/components/shared/LoadingSkeleton';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDate, formatRelative } from '@/lib/formatters';
import {
  SYSTEM_ROLES,
  ROLE_LABELS,
  FINANCE_MANAGE_ROLES,
  SETTINGS_ORG_ROLES,
  SETTINGS_ADMIN_ROLES,
  hasRole,
} from '@/lib/constants';
import { cn } from '@/lib/utils';
import {
  getOrgSettings,
  updateOrgSettings,
  listUsers,
  inviteUser,
  changeUserRole,
  deactivateUser,
  listAuditLogs,
} from '@/services/settings.service';
import { getMe, updateProfile, changePassword } from '@/services/auth.service';
import { FinanceSettingsTab } from '@/components/finance/FinanceSettingsTab';
import { InstallAppSettingsPanel } from '@/components/install/InstallAppSettingsPanel';
import { useAuthStore } from '@/store/authStore';
import type { OrgSettings, UserItem, AuditLogParams } from '@/services/settings.service';
import type { SystemRole } from '@vox/shared';

const ALL_SETTINGS_TABS = [
  { key: 'profile', label: 'My Profile' },
  { key: 'organization', label: 'Organization', roles: SETTINGS_ORG_ROLES },
  { key: 'finance', label: 'Finance Setup', roles: FINANCE_MANAGE_ROLES },
  { key: 'users', label: 'Users & Roles', roles: SETTINGS_ADMIN_ROLES },
  { key: 'audit', label: 'Audit Logs', roles: SETTINGS_ADMIN_ROLES },
] as const;

type SettingsTab = (typeof ALL_SETTINGS_TABS)[number]['key'];

export default function SettingsPage() {
  const userRole = useAuthStore((s) => s.user?.role);
  const visibleTabs = ALL_SETTINGS_TABS.filter(
    (t) => !('roles' in t) || hasRole(userRole, t.roles as readonly string[]),
  );
  const [tab, setTab] = useState<SettingsTab>('profile');

  const activeTab = visibleTabs.some((t) => t.key === tab) ? tab : visibleTabs[0]?.key ?? 'profile';

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Settings" description="Manage your account and organization preferences." />

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[var(--border)] overflow-x-auto">
        {visibleTabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
              activeTab === t.key
                ? 'border-[var(--accent-400)] text-[var(--accent-500)]'
                : 'border-transparent text-slate-500 hover:text-slate-700',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && <ProfileTab />}
      {activeTab === 'organization' && <OrganizationTab />}
      {activeTab === 'finance' && <FinanceSettingsTab />}
      {activeTab === 'users' && <UsersTab />}
      {activeTab === 'audit' && <AuditLogsTab />}
    </div>
  );
}

/* ═══════════════════════════════════════════
   Profile Tab (all users)
   ═══════════════════════════════════════════ */
function ProfileTab() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const accessToken = useAuthStore((s) => s.accessToken);

  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: getMe,
  });

  const profile = data?.data;

  useEffect(() => {
    if (!profile) return;
    setEmail(profile.email);
    setFirstName(profile.member?.firstName ?? '');
    setLastName(profile.member?.lastName ?? '');
    setPhone(profile.member?.phone ?? '');
    setWhatsapp(profile.member?.whatsappNumber ?? '');
  }, [profile]);

  const profileMut = useMutation({
    mutationFn: updateProfile,
    onSuccess: (res) => {
      toast.success('Profile updated');
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      if (res.data && user && accessToken) {
        updateUser({ ...user, email: res.data.email, role: res.data.role as SystemRole });
      }
    },
    onError: () => toast.error('Failed to update profile'),
  });

  const passwordMut = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      toast.success('Password changed');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: () => toast.error('Failed to change password'),
  });

  function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    profileMut.mutate({
      email: email.trim(),
      ...(firstName ? { firstName: firstName.trim() } : {}),
      ...(lastName ? { lastName: lastName.trim() } : {}),
      phone: phone.trim() || null,
      whatsappNumber: whatsapp.trim() || null,
    });
  }

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    passwordMut.mutate({ currentPassword, newPassword });
  }

  if (isLoading) return <TableSkeleton rows={6} cols={2} />;

  return (
    <div className="space-y-6">
      <form onSubmit={handleProfileSubmit} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold">Account Profile</h3>
          <p className="text-sm text-slate-500 mt-1">Update your login email and contact details.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          <Field label="Email">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className={inputCls} />
          </Field>
          <Field label="Role">
            <input
              value={user?.role ? ROLE_LABELS[user.role] ?? user.role : ''}
              disabled
              className={cn(inputCls, 'opacity-60 cursor-not-allowed')}
            />
          </Field>
          {profile?.member && (
            <>
              <Field label="First Name">
                <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputCls} />
              </Field>
              <Field label="Last Name">
                <input value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputCls} />
              </Field>
              <Field label="Member Number">
                <input value={profile.member.memberNumber} disabled className={cn(inputCls, 'opacity-60 cursor-not-allowed')} />
              </Field>
              <Field label="Phone">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
              </Field>
              <Field label="WhatsApp">
                <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputCls} />
              </Field>
            </>
          )}
        </div>

        <button
          type="submit"
          disabled={profileMut.isPending}
          className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors inline-flex items-center gap-2"
        >
          {profileMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Profile
        </button>
      </form>

      <form onSubmit={handlePasswordSubmit} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold">Change Password</h3>
          <p className="text-sm text-slate-500 mt-1">Use at least 8 characters with uppercase, number, and special character.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          <Field label="Current Password" span>
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required className={inputCls} />
          </Field>
          <Field label="New Password">
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required className={inputCls} />
          </Field>
          <Field label="Confirm New Password">
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className={inputCls} />
          </Field>
        </div>

        <button
          type="submit"
          disabled={passwordMut.isPending}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5 transition-colors inline-flex items-center gap-2"
        >
          {passwordMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
          Update Password
        </button>
      </form>

      <InstallAppSettingsPanel />
    </div>
  );
}

/* ═══════════════════════════════════════════
   Organization Tab
   ═══════════════════════════════════════════ */
function OrganizationTab() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['settings', 'organization'],
    queryFn: getOrgSettings,
  });

  const updateMut = useMutation({
    mutationFn: updateOrgSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'organization'] });
      toast.success('Organization settings saved');
    },
    onError: () => toast.error('Failed to save settings'),
  });

  const settings = data?.data as OrgSettings | undefined;

  const { register, handleSubmit, reset } = useForm<Partial<OrgSettings>>({
    values: settings ?? undefined,
  });

  function onSubmit(values: Partial<OrgSettings>) {
    updateMut.mutate(values);
  }

  if (isLoading) return <TableSkeleton rows={6} cols={2} />;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
        <Field label="Choir Name">
          <input {...register('choirName')} className={inputCls} />
        </Field>
        <Field label="Tagline">
          <input {...register('tagline')} className={inputCls} />
        </Field>
        <Field label="Address" span>
          <input {...register('address')} className={inputCls} />
        </Field>
        <Field label="Phone">
          <input {...register('phone')} className={inputCls} />
        </Field>
        <Field label="Email">
          <input {...register('email')} type="email" className={inputCls} />
        </Field>
        <Field label="Website">
          <input {...register('website')} className={inputCls} />
        </Field>
        <Field label="Currency">
          <input {...register('currency')} className={inputCls} placeholder="RWF" />
        </Field>
        <Field label="Date Format">
          <input {...register('dateFormat')} className={inputCls} placeholder="dd/MM/yyyy" />
        </Field>
        <Field label="Timezone">
          <input {...register('timezone')} className={inputCls} placeholder="Africa/Kigali" />
        </Field>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="submit"
          disabled={updateMut.isPending}
          className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors inline-flex items-center gap-2"
        >
          {updateMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </button>
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
        >
          Reset
        </button>
      </div>
    </form>
  );
}

/* ═══════════════════════════════════════════
   Users & Roles Tab
   ═══════════════════════════════════════════ */
function UsersTab() {
  const queryClient = useQueryClient();
  const [showInvite, setShowInvite] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['settings', 'users'],
    queryFn: listUsers,
  });

  const roleMut = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => changeUserRole(id, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'users'] });
      toast.success('Role updated');
    },
    onError: () => toast.error('Failed to update role'),
  });

  const deactivateMut = useMutation({
    mutationFn: deactivateUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'users'] });
      toast.success('User deactivated');
    },
    onError: () => toast.error('Failed to deactivate user'),
  });

  const users = (data?.data ?? []) as UserItem[];

  if (isLoading) return <TableSkeleton rows={6} cols={5} />;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => setShowInvite(true)}
          className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors inline-flex items-center gap-2"
        >
          <UserPlus className="h-4 w-4" />
          Invite User
        </button>
      </div>

      {users.length === 0 ? (
        <EmptyState
          icon={<Shield className="h-8 w-8 text-slate-400" />}
          title="No users"
          description="Invite your first user to get started."
        />
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">User</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Role</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase hidden md:table-cell">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase hidden lg:table-cell">Last Login</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-[var(--accent-400)]/20 flex items-center justify-center text-xs font-semibold text-[var(--accent-500)]">
                          {u.member
                            ? `${u.member.firstName.charAt(0)}${u.member.lastName.charAt(0)}`
                            : u.email.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium">
                            {u.member
                              ? `${u.member.firstName} ${u.member.lastName}`
                              : u.email}
                          </p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) => roleMut.mutate({ id: u.id, role: e.target.value })}
                        className="rounded-lg border border-[var(--border)] bg-transparent px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                      >
                        {SYSTEM_ROLES.map((r) => (
                          <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      <StatusBadge status={u.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell text-slate-500 text-xs">
                      {u.lastLoginAt ? formatRelative(u.lastLoginAt) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {u.isActive && (
                        <button
                          onClick={() => deactivateMut.mutate(u.id)}
                          disabled={deactivateMut.isPending}
                          className="rounded-lg border border-red-200 dark:border-red-900/50 px-3 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showInvite && (
        <InviteModal
          onClose={() => setShowInvite(false)}
          onSuccess={() => {
            setShowInvite(false);
            queryClient.invalidateQueries({ queryKey: ['settings', 'users'] });
          }}
        />
      )}
    </div>
  );
}

/* ─── Invite Modal ─── */
function InviteModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('MEMBER');

  const inviteMut = useMutation({
    mutationFn: inviteUser,
    onSuccess: () => {
      toast.success('Invitation sent');
      onSuccess();
    },
    onError: () => toast.error('Failed to invite user'),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Email is required');
      return;
    }
    inviteMut.mutate({ email: email.trim(), role });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Invite User</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={inputCls}
            >
              {SYSTEM_ROLES.map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={inviteMut.isPending}
              className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors inline-flex items-center gap-2"
            >
              <UserPlus className="h-4 w-4" />
              {inviteMut.isPending ? 'Sending…' : 'Send Invite'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   Audit Logs Tab
   ═══════════════════════════════════════════ */
function AuditLogsTab() {
  const [page, setPage] = useState(1);
  const [userFilter, setUserFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const params: AuditLogParams = {
    page,
    pageSize: 20,
    ...(userFilter ? { userId: userFilter } : {}),
    ...(entityFilter ? { entity: entityFilter } : {}),
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  };

  const { data, isLoading } = useQuery({
    queryKey: ['settings', 'audit-logs', params],
    queryFn: () => listAuditLogs(params),
  });

  const logs = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">User ID</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={userFilter}
              onChange={(e) => { setUserFilter(e.target.value); setPage(1); }}
              placeholder="Filter by user…"
              className="rounded-lg border border-[var(--border)] bg-transparent py-2 pl-8 pr-3 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40 w-44"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Entity</label>
          <input
            type="text"
            value={entityFilter}
            onChange={(e) => { setEntityFilter(e.target.value); setPage(1); }}
            placeholder="e.g. Member"
            className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40 w-36"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">From</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
            className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">To</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
            className="rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
          />
        </div>
        {(userFilter || entityFilter || startDate || endDate) && (
          <button
            onClick={() => { setUserFilter(''); setEntityFilter(''); setStartDate(''); setEndDate(''); setPage(1); }}
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 pb-2"
          >
            <X className="h-3 w-3" /> Reset
          </button>
        )}
      </div>

      {isLoading ? (
        <TableSkeleton rows={8} cols={5} />
      ) : logs.length === 0 ? (
        <EmptyState title="No audit logs" description="No activity recorded yet." />
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">User</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Action</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Entity</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase hidden md:table-cell">Entity ID</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-3 px-4">
                      <span className="font-medium">
                        {log.user?.member
                          ? `${log.user.member.firstName} ${log.user.member.lastName}`
                          : log.user?.email ?? log.userId}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{log.entity}</td>
                    <td className="py-3 px-4 hidden md:table-cell font-mono text-xs text-slate-500 max-w-[120px] truncate">
                      {log.entityId}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">{formatDate(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3">
              <span className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} total)
              </span>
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

/* ─── Shared helpers ─── */
const inputCls =
  'w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40';

function Field({
  label,
  children,
  span,
}: {
  label: string;
  children: React.ReactNode;
  span?: boolean;
}) {
  return (
    <div className={span ? 'md:col-span-2' : ''}>
      <label className="block text-sm font-medium mb-1.5">{label}</label>
      {children}
    </div>
  );
}
