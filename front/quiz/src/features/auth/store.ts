import { create } from 'zustand';

import { clearStoredSession, loadStoredSession, saveStoredSession } from './session-storage';
import type { AuthResponse, User } from './types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  hydrate: () => Promise<void>;
  saveSession: (auth: AuthResponse) => Promise<void>;
  setUser: (user: User) => void;
  signOut: () => Promise<void>;
}

let hydrating = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  accessToken: null,
  refreshToken: null,
  user: null,

  hydrate: async () => {
    if (hydrating || get().status !== 'loading') {
      return;
    }

    hydrating = true;

    try {
      const session = await loadStoredSession();

      if (session) {
        set({
          status: 'authenticated',
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          user: session.user,
        });
      } else {
        set({ status: 'unauthenticated', accessToken: null, refreshToken: null, user: null });
      }
    } catch {
      set({ status: 'unauthenticated', accessToken: null, refreshToken: null, user: null });
    } finally {
      hydrating = false;
    }
  },

  saveSession: async (auth) => {
    set({
      status: 'authenticated',
      accessToken: auth.accessToken,
      refreshToken: auth.refreshToken,
      user: auth.user,
    });

    try {
      await saveStoredSession({
        accessToken: auth.accessToken,
        refreshToken: auth.refreshToken,
        user: auth.user,
      });
    } catch (error) {
      console.warn('Não foi possível salvar a sessão no SecureStore.', error);
    }
  },

  setUser: (user) => {
    set({ user });

    const { accessToken, refreshToken } = get();

    if (accessToken && refreshToken) {
      void saveStoredSession({ accessToken, refreshToken, user }).catch(() => undefined);
    }
  },

  signOut: async () => {
    set({ status: 'unauthenticated', accessToken: null, refreshToken: null, user: null });

    try {
      await clearStoredSession();
    } catch (error) {
      console.warn('Não foi possível limpar a sessão do SecureStore.', error);
    }
  },
}));
