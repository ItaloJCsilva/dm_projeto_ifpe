import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { User } from './types';

const KEYS = {
  accessToken: 'quizarena.accessToken',
  refreshToken: 'quizarena.refreshToken',
  user: 'quizarena.user',
} as const;

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: User;
}

function isWeb(): boolean {
  return Platform.OS === 'web';
}

async function getStoredItem(key: string): Promise<string | null> {
  if (isWeb()) {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  return SecureStore.getItemAsync(key);
}

async function setStoredItem(key: string, value: string): Promise<void> {
  if (isWeb()) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch {
      // Armazenamento web indisponível (ex.: navegação privada).
    }
    return;
  }

  await SecureStore.setItemAsync(key, value);
}

async function removeStoredItem(key: string): Promise<void> {
  if (isWeb()) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch {
      // Armazenamento web indisponível.
    }
    return;
  }

  await SecureStore.deleteItemAsync(key);
}

export async function loadStoredSession(): Promise<StoredSession | null> {
  try {
    const [accessToken, refreshToken, rawUser] = await Promise.all([
      getStoredItem(KEYS.accessToken),
      getStoredItem(KEYS.refreshToken),
      getStoredItem(KEYS.user),
    ]);

    if (!accessToken || !refreshToken || !rawUser) {
      return null;
    }

    const user = JSON.parse(rawUser) as User;

    if (!user || typeof user.username !== 'string' || typeof user.email !== 'string') {
      await clearStoredSession();
      return null;
    }

    return { accessToken, refreshToken, user };
  } catch {
    return null;
  }
}

export async function saveStoredSession(session: StoredSession): Promise<void> {
  await Promise.all([
    setStoredItem(KEYS.accessToken, session.accessToken),
    setStoredItem(KEYS.refreshToken, session.refreshToken),
    setStoredItem(KEYS.user, JSON.stringify(session.user)),
  ]);
}

export async function clearStoredSession(): Promise<void> {
  await Promise.all([
    removeStoredItem(KEYS.accessToken),
    removeStoredItem(KEYS.refreshToken),
    removeStoredItem(KEYS.user),
  ]);
}
