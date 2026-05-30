'use client';

import { useEffect, useState, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { MobileNav } from '@/components/layout/MobileNav';
import { DashboardSkeleton } from '@/components/shared/LoadingSkeleton';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/members': 'Members',
  '/members/new': 'Add Member',
  '/departments': 'Departments',
  '/attendance': 'Attendance',
  '/finance/contributions': 'Contributions',
  '/finance/my-contributions': 'My Contributions',
  '/finance/income': 'Income',
  '/finance/expenses': 'Expenses',
  '/finance/budget': 'Budget',
  '/events': 'Events',
  '/reports': 'Reports',
  '/documents': 'Documents',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
};

function getPageTitle(pathname: string | null): string {
  if (!pathname) return 'Dashboard';
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.startsWith('/members/') && pathname.includes('/edit')) return 'Edit Member';
  if (pathname.startsWith('/members/')) return 'Member Details';
  if (pathname.startsWith('/events/')) return 'Event Details';
  if (pathname.startsWith('/finance/budget/')) return 'Budget Details';
  if (pathname.startsWith('/settings/')) return 'Settings';
  return 'Vox Amoris';
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    // Only redirect to /login once Zustand persist has finished restoring
    // session from storage; otherwise a hard refresh would briefly see
    // user === null and bounce out, looking like an auto-logout.
    if (!hydrated) return;
    if (!user) {
      const next = encodeURIComponent(`${pathname ?? ''}`);
      router.replace(next ? `/login?next=${next}` : '/login');
    }
  }, [hydrated, user, pathname, router]);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Wait for auth restore (AuthBootstrap) before deciding logged-in state.
  if (!hydrated) return <DashboardSkeleton />;

  // Session missing — redirect runs in useEffect; avoid flashing dashboard chrome.
  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden lg:block w-[260px]">
        <Sidebar />
      </aside>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 lg:hidden"
              onClick={closeMobile}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed inset-y-0 left-0 z-50 w-[280px] lg:hidden"
            >
              <Sidebar mobile onClose={closeMobile} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content area */}
      <div className="lg:ml-[260px] flex flex-col min-h-screen">
        <TopBar
          title={getPageTitle(pathname)}
          onMenuClick={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-6">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <MobileNav />
    </div>
  );
}
