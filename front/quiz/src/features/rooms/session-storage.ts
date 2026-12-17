import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { PlayerSession } from './types';

const STORAGE_KEY = 'quizarena.playerSession';

function isWeb(): boolean {
  return Platform.OS === 'web';
}

async function readRaw(): Promise<string | null> {
  if (isWeb()) {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  return SecureStore.getItemAsync(STORAGE_KEY);
}

async function writeRaw(value: string): Promise<void> {
  if (isWeb()) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, value);
      }
    } catch {
      // Armazenamento web indisponível (ex.: navegação privada).
    }
    return;
  }

  await SecureStore.setItemAsync(STORAGE_KEY, value);
}

async function removeRaw(): Promise<void> {
  if (isWeb()) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Armazenamento web indisponível.
    }
    return;
  }

  await SecureStore.deleteItemAsync(STORAGE_KEY);
}

function isValidSession(value: unknown): value is PlayerSession {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const session = value as Partial<PlayerSession>;

  return (
    typeof session.pin === 'string' &&
    /^\d{6}$/.test(session.pin) &&
    typeof session.participantId === 'number' &&
    typeof session.displayName === 'string' &&
    typeof session.guest === 'boolean' &&
    typeof session.playerToken === 'string' &&
    typeof session.expiresAt === 'number'
  );
}

export async function loadStoredPlayerSession(): Promise<PlayerSession | null> {
  try {
    const raw = await readRaw();

    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);

    if (!isValidSession(parsed)) {
      await removeRaw();
      return null;
    }

    if (parsed.expiresAt <= Date.now()) {
      await removeRaw();
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function saveStoredPlayerSession(session: PlayerSession): Promise<void> {
  await writeRaw(JSON.stringify(session));
}

export async function clearStoredPlayerSession(): Promise<void> {
  await removeRaw();
}
