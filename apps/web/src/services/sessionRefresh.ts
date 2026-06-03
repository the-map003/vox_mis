import type { InternalAxiosRequestConfig } from 'axios';
import type { JwtUser } from '@vox/shared';
import { api } from './api';
import { useAuthStore } from '@/store/authStore';

const REMEMBER_PREF_KEY = 'vox-auth-remember';
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let refreshPromise: Promise<boolean> | null = null;

export function getRememberPreference(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(REMEMBER_PREF_KEY) === '1';
}

export function setRememberPreference(remember: boolean) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(REMEMBER_PREF_KEY, remember ? '1' : '0');
}

export function getAccessTokenExpiryMs(token: string): number | null {
  try {
    const segment = token.split('.')[1];
    if (!segment) return null;
    const payload = JSON.parse(atob(segment.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isAccessTokenExpired(token: string, skewMs = 60_000): boolean {
  const exp = getAccessTokenExpiryMs(token);
  if (!exp) return false;
  return Date.now() >= exp - skewMs;
}

/** Exchange HttpOnly refresh cookie for a new access token (extends sliding session). */
export async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const { data } = await api.post<{
        success: boolean;
        data?: { accessToken: string; user: JwtUser; rememberMe?: boolean };
      }>('/auth/refresh');

      if (!data.success || !data.data?.accessToken) return false;

      const rememberMe = data.data.rememberMe ?? getRememberPreference();
      useAuthStore.getState().setSession(data.data.accessToken, data.data.user, rememberMe);
      scheduleAccessTokenRefresh();
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/** Refresh shortly before the access token expires so active users stay signed in. */
export function scheduleAccessTokenRefresh() {
  if (refreshTimer) clearTimeout(refreshTimer);

  const token = useAuthStore.getState().accessToken;
  if (!token) return;

  const exp = getAccessTokenExpiryMs(token);
  if (!exp) return;

  const refreshAt = exp - 2 * 60 * 1000;
  const delay = Math.max(refreshAt - Date.now(), 30_000);

  refreshTimer = setTimeout(() => {
    void refreshAccessToken().then((ok) => {
      if (!ok) useAuthStore.getState().clear();
    });
  }, delay);
}

export function clearAccessTokenRefreshTimer() {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
}

export function setupActivityRefresh() {
  if (typeof window === 'undefined') return;

  const onVisible = () => {
    if (document.visibilityState !== 'visible') return;
    const token = useAuthStore.getState().accessToken;
    if (!token) return;
    if (isAccessTokenExpired(token, 5 * 60_000)) {
      void refreshAccessToken();
    }
  };

  document.addEventListener('visibilitychange', onVisible);
  return () => document.removeEventListener('visibilitychange', onVisible);
}

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export async function tryRefreshAndRetryRequest(error: {
  config?: RetryableConfig;
  response?: { status?: number };
}): Promise<boolean> {
  const status = error.response?.status;
  const config = error.config;
  if (status !== 401 || !config || config._retry) return false;

  config._retry = true;
  const ok = await refreshAccessToken();
  return ok;
}
