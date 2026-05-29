import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setAccessToken } from '@/services/api';
import type { JwtUser } from '@vox/shared';

type AuthState = {
  accessToken: string | null;
  user: JwtUser | null;
  hydrated: boolean;
  setSession: (accessToken: string, user: JwtUser) => void;
  updateUser: (user: JwtUser) => void;
  clear: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      hydrated: false,
      setSession: (accessToken, user) => {
        setAccessToken(accessToken);
        set({ accessToken, user, hydrated: true });
      },
      updateUser: (user) => set({ user }),
      clear: () => {
        setAccessToken(null);
        set({ accessToken: null, user: null, hydrated: true });
      },
    }),
    {
      name: 'vox-auth',
      partialize: (s) => ({ accessToken: s.accessToken, user: s.user }),
      onRehydrateStorage: () => (state, error) => {
        if (!error && state?.accessToken) {
          setAccessToken(state.accessToken);
        }
        useAuthStore.setState({ hydrated: true });
      },
    },
  ),
);

// Fallback: if the persist middleware finishes synchronously before any
// component subscribes (common in Zustand v5 when localStorage is fast),
// the onRehydrateStorage callback already ran. We guarantee hydrated is
// flipped to true using a microtask so React sees the update on first render.
if (typeof window !== 'undefined') {
  Promise.resolve().then(() => {
    if (!useAuthStore.getState().hydrated) {
      const stored = useAuthStore.getState();
      if (stored.accessToken) setAccessToken(stored.accessToken);
      useAuthStore.setState({ hydrated: true });
    }
  });
}
