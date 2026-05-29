'use client';

import { useState, Fragment } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  HandCoins,
  CalendarDays,
  Megaphone,
  Server,
  CheckCheck,
  Trash2,
  Send,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton } from '@/components/shared/LoadingSkeleton';
import { formatRelative } from '@/lib/formatters';
import { SYSTEM_ROLES, ROLE_LABELS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import {
  listNotifications,
  markRead,
  markAllRead,
  deleteNotification,
  broadcast,
} from '@/services/notifications.service';
import type { Notification, NotificationListParams } from '@/services/notifications.service';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'CONTRIBUTION', label: 'Contributions' },
  { key: 'EVENT', label: 'Events' },
  { key: 'ANNOUNCEMENT', label: 'Announcements' },
  { key: 'SYSTEM', label: 'System' },
] as const;

type Tab = (typeof TABS)[number]['key'];

const typeConfig: Record<
  string,
  { icon: React.ReactNode; color: string; bg: string }
> = {
  CONTRIBUTION: {
    icon: <HandCoins className="h-4 w-4" />,
    color: 'text-emerald-600',
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
  },
  EVENT: {
    icon: <CalendarDays className="h-4 w-4" />,
    color: 'text-blue-600',
    bg: 'bg-blue-100 dark:bg-blue-900/30',
  },
  ANNOUNCEMENT: {
    icon: <Megaphone className="h-4 w-4" />,
    color: 'text-amber-600',
    bg: 'bg-amber-100 dark:bg-amber-900/30',
  },
  SYSTEM: {
    icon: <Server className="h-4 w-4" />,
    color: 'text-slate-600',
    bg: 'bg-slate-100 dark:bg-slate-800',
  },
};

const ADMIN_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT', 'SECRETARY'];

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role && ADMIN_ROLES.includes(user.role);

  const [tab, setTab] = useState<Tab>('all');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showBroadcast, setShowBroadcast] = useState(false);

  const params: NotificationListParams = {
    page,
    pageSize: 20,
    ...(tab === 'unread' ? { unreadOnly: true } : {}),
    ...(tab !== 'all' && tab !== 'unread' ? { type: tab } : {}),
  };

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', params],
    queryFn: () => listNotifications(params),
  });

  const markReadMut = useMutation({
    mutationFn: markRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMut = useMutation({
    mutationFn: markAllRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('All notifications marked as read');
    },
    onError: () => toast.error('Failed to mark all as read'),
  });

  const deleteMut = useMutation({
    mutationFn: deleteNotification,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Notification deleted');
    },
    onError: () => toast.error('Failed to delete notification'),
  });

  const notifications = (data?.data ?? []) as Notification[];
  const pagination = data?.pagination;

  function handleExpand(n: Notification) {
    if (expandedId === n.id) {
      setExpandedId(null);
    } else {
      setExpandedId(n.id);
      if (!n.isRead) markReadMut.mutate(n.id);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Notifications"
        description="Stay updated with choir activities."
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => markAllMut.mutate()}
              disabled={markAllMut.isPending}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5 inline-flex items-center gap-2 transition-colors"
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </button>
            {isAdmin && (
              <button
                onClick={() => setShowBroadcast(true)}
                className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors inline-flex items-center gap-2"
              >
                <Megaphone className="h-4 w-4" />
                Broadcast
              </button>
            )}
          </div>
        }
      />

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[var(--border)] overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setPage(1); }}
            className={cn(
              'px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
              tab === t.key
                ? 'border-[var(--accent-400)] text-[var(--accent-500)]'
                : 'border-transparent text-slate-500 hover:text-slate-700',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* List */}
      {isLoading ? (
        <TableSkeleton rows={6} cols={3} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-8 w-8 text-slate-400" />}
          title="No notifications"
          description={tab === 'unread' ? "You're all caught up!" : 'Nothing here yet.'}
        />
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
          {notifications.map((n) => {
            const cfg = (typeConfig[n.type] ?? typeConfig['SYSTEM'])!;
            const expanded = expandedId === n.id;
            return (
              <Fragment key={n.id}>
                <button
                  onClick={() => handleExpand(n)}
                  className="w-full text-left px-5 py-4 flex items-start gap-4 hover:bg-slate-50/50 dark:hover:bg-white/[.02] transition-colors"
                >
                  {/* Unread dot */}
                  <div className="pt-1 w-2 shrink-0">
                    {!n.isRead && (
                      <div className="h-2 w-2 rounded-full bg-blue-500" />
                    )}
                  </div>

                  {/* Type Icon */}
                  <div className={cn('rounded-lg p-2 shrink-0', cfg.bg, cfg.color)}>
                    {cfg.icon}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm', !n.isRead ? 'font-semibold' : 'font-medium')}>
                      {n.title}
                    </p>
                    {!expanded && (
                      <p className="mt-0.5 text-sm text-slate-500 truncate">
                        {n.message}
                      </p>
                    )}
                  </div>

                  {/* Timestamp + Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-slate-400 whitespace-nowrap">
                      {formatRelative(n.createdAt)}
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteMut.mutate(n.id); }}
                      className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </button>

                {/* Expanded message */}
                {expanded && (
                  <div className="px-5 pb-4 pl-[4.75rem]">
                    <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                      {n.message}
                    </p>
                  </div>
                )}
              </Fragment>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Page {pagination.page} of {pagination.totalPages}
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

      {/* Broadcast Modal */}
      {showBroadcast && (
        <BroadcastModal
          onClose={() => setShowBroadcast(false)}
          onSuccess={() => {
            setShowBroadcast(false);
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
          }}
        />
      )}
    </div>
  );
}

/* ─── Broadcast Modal ─── */
function BroadcastModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState('');

  const broadcastMut = useMutation({
    mutationFn: broadcast,
    onSuccess: () => {
      toast.success('Announcement broadcast sent');
      onSuccess();
    },
    onError: () => toast.error('Failed to send broadcast'),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      toast.error('Title and message are required');
      return;
    }
    broadcastMut.mutate({
      title: title.trim(),
      message: message.trim(),
      ...(targetRole ? { targetRole } : {}),
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Broadcast Announcement</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement title"
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your announcement…"
              rows={4}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Target Role (optional)</label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            >
              <option value="">All members</option>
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
              disabled={broadcastMut.isPending}
              className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors inline-flex items-center gap-2"
            >
              <Send className="h-4 w-4" />
              {broadcastMut.isPending ? 'Sending…' : 'Send Broadcast'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
