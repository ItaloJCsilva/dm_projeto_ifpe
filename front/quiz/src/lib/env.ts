import Constants from 'expo-constants';
import { Platform } from 'react-native';

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

/**
 * Resolve a URL da API.
 *
 * 1. `EXPO_PUBLIC_API_URL` (definida em `.env` / `.env.local`) tem prioridade.
 * 2. Em desenvolvimento, usa o mesmo host do Metro (Expo Go) na porta 8080.
 * 3. Em builds sem variável configurada, cai para localhost.
 */
function resolveApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;

  if (configured && configured.trim().length > 0) {
    return stripTrailingSlash(configured.trim());
  }

  if (__DEV__) {
    const hostUri = Constants.expoConfig?.hostUri;
    const host = hostUri?.replace(/:\d+$/, '');

    if (host) {
      return `http://${host}:8080`;
    }

    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:8080';
    }
  }

  return 'http://localhost:8080';
}

export const API_BASE_URL = resolveApiBaseUrl();
export const REQUEST_TIMEOUT_MS = 15_000;
