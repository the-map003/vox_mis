'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarCheck,
  HandCoins,
  ArrowUpRight,
  ArrowDownRight,
  PiggyBank,
  CalendarDays,
  BarChart3,
  FileText,
  Bell,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  ROLE_LABELS,
  FINANCE_VIEW_ROLES,
  FINANCE_MANAGE_ROLES,
  ATTENDANCE_MANAGE_ROLES,
  DEPARTMENT_MANAGE_ROLES,
  MEMBER_LIST_ROLES,
  MEMBER_CONTRIBUTION_VIEW_ROLES,
  REPORTS_VIEW_ROLES,
} from '@/lib/constants';
import type { SystemRole } from '@vox/shared';

type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  roles?: string[];
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const iconCls = 'h-4 w-4 shrink-0';

const navGroups: NavGroup[] = [
  {
    label: 'Main',
    items: [{ href: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className={iconCls} /> }],
  },
  {
    label: 'Members',
    items: [
      { href: '/members', label: 'All Members', icon: <Users className={iconCls} />, roles: [...MEMBER_LIST_ROLES] },
      {
        href: '/departments',
        label: 'Departments',
        icon: <Building2 className={iconCls} />,
        roles: [...DEPARTMENT_MANAGE_ROLES],
      },
      { href: '/attendance', label: 'Attendance', icon: <CalendarCheck className={iconCls} />, roles: [...ATTENDANCE_MANAGE_ROLES] },
    ],
  },
  {
    label: 'Finance',
    items: [
      {
        href: '/finance/contributions',
        label: 'My Contributions',
        icon: <HandCoins className={iconCls} />,
        roles: [...MEMBER_CONTRIBUTION_VIEW_ROLES],
      },
      { href: '/finance/contributions', label: 'Contributions', icon: <HandCoins className={iconCls} />, roles: [...FINANCE_VIEW_ROLES] },
      { href: '/finance/income', label: 'Income', icon: <ArrowUpRight className={iconCls} />, roles: [...FINANCE_MANAGE_ROLES] },
      { href: '/finance/expenses', label: 'Expenses', icon: <ArrowDownRight className={iconCls} />, roles: [...FINANCE_MANAGE_ROLES] },
      { href: '/finance/budget', label: 'Budget', icon: <PiggyBank className={iconCls} />, roles: [...FINANCE_MANAGE_ROLES] },
    ],
  },
  {
    label: 'Events',
    items: [{ href: '/events', label: 'Events', icon: <CalendarDays className={iconCls} /> }],
  },
  {
    label: 'Reports',
    items: [{ href: '/reports', label: 'Reports', icon: <BarChart3 className={iconCls} />, roles: [...REPORTS_VIEW_ROLES] }],
  },
  {
    label: 'Documents',
    items: [{ href: '/documents', label: 'Documents', icon: <FileText className={iconCls} /> }],
  },
  {
    label: 'Communication',
    items: [{ href: '/notifications', label: 'Notifications', icon: <Bell className={iconCls} /> }],
  },
  {
    label: 'Admin',
    items: [
      {
        href: '/settings',
        label: 'Settings',
        icon: <Settings className={iconCls} />,
      },
    ],
  },
];

type SidebarProps = {
  mobile?: boolean;
  onClose?: () => void;
};

export function Sidebar({ mobile, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);

  const isActive = (href: string) =>
    pathname === href || pathname?.startsWith(`${href}/`);

  const userRole = user?.role as SystemRole | undefined;

  return (
    <div className="flex h-full flex-col bg-[var(--sidebar-bg)] text-[var(--sidebar-text)]">
      <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-white/10">
        <Link href="/dashboard" className="flex items-center gap-3 min-w-0">
          <Image
            src="/assets/images/logo.png"
            alt="Vox Amoris"
            width={40}
            height={40}
            priority
            className="h-10 w-10 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <div className="font-display text-xl leading-tight text-[var(--accent-300)] truncate">
              Vox Amoris
            </div>
            <div className="text-[10px] text-white/60 mt-0.5">Choir MIS</div>
          </div>
        </Link>
        {mobile && (
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.roles || (userRole && item.roles.includes(userRole)),
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.label}>
              <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/40">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={mobile ? onClose : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                        active
                          ? 'bg-[var(--accent-400)]/10 text-white border-l-[3px] border-[var(--accent-400)]'
                          : 'hover:bg-white/5 text-white/70 hover:text-white',
                      )}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                      {item.badge != null && item.badge > 0 && (
                        <span className="ml-auto rounded-full bg-[var(--accent-400)] px-2 py-0.5 text-[10px] font-semibold text-white">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-[var(--accent-400)]/20 flex items-center justify-center text-sm font-semibold text-[var(--accent-300)]">
            {user?.email?.charAt(0).toUpperCase() ?? 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm text-white truncate">{user?.email}</div>
            <div className="text-[10px] text-white/50">
              {userRole ? ROLE_LABELS[userRole] ?? userRole : ''}
            </div>
          </div>
          <button
            onClick={() => {
              clear();
              router.push('/login');
            }}
            className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-white"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
