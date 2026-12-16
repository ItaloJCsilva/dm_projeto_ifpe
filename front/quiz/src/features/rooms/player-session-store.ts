import { create } from 'zustand';

import {
  clearStoredPlayerSession,
  loadStoredPlayerSession,
  saveStoredPlayerSession,
} from './session-storage';
import type { PlayerSession } from './types';

export type PlayerSessionStatus = 'loading' | 'ready';

interface PlayerSessionState {
  status: PlayerSessionStatus;
  session: PlayerSession | null;
  hydrate: () => Promise<void>;
  save: (session: PlayerSession) => Promise<void>;
  clear: () => Promise<void>;
}

let hydrating = false;

export const usePlayerSessionStore = create<PlayerSessionState>((set, get) => ({
  status: 'loading',
  session: null,

  hydrate: async () => {
    if (hydrating || get().status === 'ready') {
      return;
    }

    hydrating = true;

    try {
      const session = await loadStoredPlayerSession();
      set({ session, status: 'ready' });
    } catch {
      set({ session: null, status: 'ready' });
    } finally {
      hydrating = false;
    }
  },

  save: async (session) => {
    set({ session, status: 'ready' });

    try {
      await saveStoredPlayerSession(session);
    } catch (error) {
      console.warn('Não foi possível salvar a sessão da partida.', error);
    }
  },

  clear: async () => {
    set({ session: null });
    try {
      await clearStoredPlayerSession();
    } catch (error) {
      console.warn('Não foi possível limpar a sessão da partida.', error);
    }
  },
}));
