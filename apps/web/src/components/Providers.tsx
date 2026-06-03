'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { tryRefreshAndRetryRequest, setupActivityRefresh } from '@/services/sessionRefresh';
import { AuthBootstrap } from '@/components/AuthBootstrap';
import { InstallAppPrompt } from '@/components/InstallAppPrompt';

export function Providers({ children }: { children: React.ReactNode }) {
  const [qc] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Reasonable defaults that avoid noisy dev refetches and keep
            // the dashboard feeling snappy after a Fast Refresh.
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (failureCount, err) => {
              const status = (err as AxiosError | undefined)?.response?.status;
              if (status === 401 || status === 403) return false;
              return failureCount < 1;
            },
          },
        },
      }),
  );

  const installed = useRef(false);

  useEffect(() => {
    if (installed.current) return;
    installed.current = true;

    const removeActivityRefresh = setupActivityRefresh();

    const id = api.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const status = error?.response?.status;
        if (status !== 401) return Promise.reject(error);
        if (typeof window === 'undefined') return Promise.reject(error);

        const hadSession = Boolean(useAuthStore.getState().accessToken);
        if (!hadSession) return Promise.reject(error);

        const refreshed = await tryRefreshAndRetryRequest(error);
        if (refreshed && error.config) {
          return api.request(error.config);
        }

        useAuthStore.getState().clear();

        const { pathname, search } = window.location;
        if (!pathname.startsWith('/login')) {
          const next = encodeURIComponent(`${pathname}${search}`);
          window.location.replace(`/login?next=${next}`);
        }
        return Promise.reject(error);
      },
    );

    return () => {
      removeActivityRefresh?.();
      api.interceptors.response.eject(id);
      installed.current = false;
    };
  }, []);

  return (
    <QueryClientProvider client={qc}>
      <AuthBootstrap>
        {children}
        <InstallAppPrompt />
      </AuthBootstrap>
    </QueryClientProvider>
  );
}
