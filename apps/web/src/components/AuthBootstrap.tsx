'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import type { SystemRole } from '@vox/shared';
import { getMe } from '@/services/auth.service';
import { refreshAccessToken, isAccessTokenExpired } from '@/services/sessionRefresh';
import { useAuthStore } from '@/store/authStore';

/**
 * Waits for Zustand persist to restore auth from localStorage before rendering
 * children. We simply subscribe to the `hydrated` flag that `onRehydrateStorage`
 * flips to true — no reliance on the Zustand v5 persist API (hasHydrated /
 * onFinishHydration), which behaves inconsistently in the browser.
 */
export function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const hydrated = useAuthStore((s) => s.hydrated);
  const synced = useRef(false);

  useEffect(() => {
    if (!hydrated || synced.current) return;
    const token = useAuthStore.getState().accessToken;
    if (!token) return;
    synced.current = true;

    const bootstrap = async () => {
      if (isAccessTokenExpired(token)) {
        const ok = await refreshAccessToken();
        if (!ok) {
          useAuthStore.getState().clear();
          synced.current = false;
          return;
        }
      }

      try {
        const res = await getMe();
        if (!res.success || !res.data) return;
        const current = useAuthStore.getState().user;
        if (!current) return;
        const m = res.data.member;
        useAuthStore.getState().updateUser({
          id: current.id,
          email: res.data.email,
          role: res.data.role as SystemRole,
          memberId: m?.id ?? null,
          memberName: m ? `${m.firstName} ${m.lastName}`.trim() : null,
        });
      } catch {
        const ok = await refreshAccessToken();
        if (!ok) {
          useAuthStore.getState().clear();
        }
        synced.current = false;
      }
    };

    void bootstrap();
  }, [hydrated]);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[var(--bg)]">
        <Image
          src="/assets/images/logo.png"
          alt="Vox Amoris"
          width={56}
          height={56}
          priority
          className="h-14 w-14 object-contain animate-pulse"
        />
        <p className="text-sm text-slate-500">Loading…</p>
      </div>
    );
  }

  return <>{children}</>;
}
