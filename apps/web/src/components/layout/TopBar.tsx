'use client';

import { useState } from 'react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import { Menu, Search, Sun, Moon, Bell, LogOut } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import { ROLE_LABELS } from '@/lib/constants';

type TopBarProps = {
  title: string;
  onMenuClick: () => void;
};

export function TopBar({ title, onMenuClick }: TopBarProps) {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-[var(--border)] bg-[var(--card)] px-4 lg:px-6">
      <button onClick={onMenuClick} className="lg:hidden p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5">
        <Menu className="h-5 w-5" />
      </button>

      <h1 className="font-display text-xl lg:text-2xl font-semibold truncate">{title}</h1>

      <div className="hidden md:flex flex-1 max-w-md mx-auto">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search members, events, transactions…"
            className="w-full rounded-lg border border-[var(--border)] bg-transparent py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
          />
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
          title="Toggle theme"
        >
          <Sun className="h-4 w-4 hidden dark:block" />
          <Moon className="h-4 w-4 block dark:hidden" />
        </button>

        <button
          onClick={() => router.push('/notifications')}
          className="relative p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
          title="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>

        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/5"
          >
            <div className="h-8 w-8 rounded-full bg-[var(--accent-400)]/20 flex items-center justify-center text-sm font-semibold text-[var(--accent-500)]">
              {user?.email?.charAt(0).toUpperCase() ?? 'U'}
            </div>
            <div className="hidden md:block text-left">
              <div className="text-sm font-medium truncate max-w-[120px]">{user?.email}</div>
              <div className="text-[10px] text-slate-500">
                {user?.role ? ROLE_LABELS[user.role] ?? user.role : ''}
              </div>
            </div>
          </button>
          {showUserMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
              <div className="absolute right-0 top-full mt-1 z-50 w-48 rounded-lg border border-[var(--border)] bg-[var(--card)] py-1 shadow-lg">
                <button
                  onClick={() => {
                    clear();
                    router.push('/login');
                    setShowUserMenu(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
