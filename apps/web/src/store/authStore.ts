import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { setAccessToken } from '@/services/api';
import {
  clearAccessTokenRefreshTimer,
  scheduleAccessTokenRefresh,
  setRememberPreference,
} from '@/services/sessionRefresh';
import type { JwtUser } from '@vox/shared';

const AUTH_STORAGE_KEY = 'vox-auth';

function getAuthStorage(): Storage {
  if (typeof window === 'undefined') return localStorage;
  return localStorage.getItem('vox-auth-remember') === '1' ? localStorage : sessionStorage;
}

const authStorage: StateStorage = {
  getItem: (name) => getAuthStorage().getItem(name),
  setItem: (name, value) => getAuthStorage().setItem(name, value),
  removeItem: (name) => {
    localStorage.removeItem(name);
    sessionStorage.removeItem(name);
  },
};

type AuthState = {
  accessToken: string | null;
  user: JwtUser | null;
  rememberMe: boolean;
  hydrated: boolean;
  setSession: (accessToken: string, user: JwtUser, rememberMe?: boolean) => void;
  updateUser: (user: JwtUser) => void;
  clear: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      rememberMe: false,
      hydrated: false,
      setSession: (accessToken, user, rememberMe = false) => {
        setRememberPreference(rememberMe);
        if (typeof window !== 'undefined') {
          if (rememberMe) {
            sessionStorage.removeItem(AUTH_STORAGE_KEY);
          } else {
            localStorage.removeItem(AUTH_STORAGE_KEY);
          }
        }
        setAccessToken(accessToken);
        set({ accessToken, user, rememberMe, hydrated: true });
        scheduleAccessTokenRefresh();
      },
      updateUser: (user) => set({ user }),
      clear: () => {
        clearAccessTokenRefreshTimer();
        setRememberPreference(false);
        if (typeof window !== 'undefined') {
          localStorage.removeItem(AUTH_STORAGE_KEY);
          sessionStorage.removeItem(AUTH_STORAGE_KEY);
        }
        setAccessToken(null);
        set({ accessToken: null, user: null, rememberMe: false, hydrated: true });
      },
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => authStorage),
      partialize: (s) => ({ accessToken: s.accessToken, user: s.user, rememberMe: s.rememberMe }),
      onRehydrateStorage: () => (state, error) => {
        if (!error && state?.accessToken) {
          setAccessToken(state.accessToken);
          setRememberPreference(state.rememberMe);
          scheduleAccessTokenRefresh();
        }
        useAuthStore.setState({ hydrated: true });
      },
    },
  ),
);

if (typeof window !== 'undefined') {
  Promise.resolve().then(() => {
    if (!useAuthStore.getState().hydrated) {
      const stored = useAuthStore.getState();
      if (stored.accessToken) {
        setAccessToken(stored.accessToken);
        setRememberPreference(stored.rememberMe);
        scheduleAccessTokenRefresh();
      }
      useAuthStore.setState({ hydrated: true });
    }
  });
}
