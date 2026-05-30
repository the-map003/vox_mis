'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, HandCoins, CalendarDays, Bell } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import {
  FINANCE_VIEW_ROLES,
  MEMBER_CONTRIBUTION_VIEW_ROLES,
  MEMBER_LIST_ROLES,
} from '@/lib/constants';
import type { SystemRole } from '@vox/shared';

const items: Array<{
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: string[];
}> = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/members', label: 'Members', icon: Users, roles: [...MEMBER_LIST_ROLES] },
  {
    href: '/finance/contributions',
    label: 'Finance',
    icon: HandCoins,
    roles: [...FINANCE_VIEW_ROLES, ...MEMBER_CONTRIBUTION_VIEW_ROLES],
  },
  { href: '/events', label: 'Events', icon: CalendarDays },
  { href: '/notifications', label: 'Alerts', icon: Bell },
];

export function MobileNav() {
  const pathname = usePathname();
  const userRole = useAuthStore((s) => s.user?.role) as SystemRole | undefined;

  const visible = items.filter(
    (item) => !item.roles || (userRole && item.roles.includes(userRole)),
  );

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 flex lg:hidden items-center justify-around border-t border-[var(--border)] bg-[var(--card)] py-1.5 px-2 safe-area-bottom">
      {visible.map((item) => {
        const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 text-[10px] font-medium transition-colors min-w-[56px]',
              active
                ? 'text-[var(--accent-500)]'
                : 'text-slate-500 dark:text-slate-400',
            )}
          >
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
