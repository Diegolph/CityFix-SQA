import type { TokenPair } from '@cityfix/shared';

// El access token vive en memoria; el refresh token en localStorage para sobrevivir a recargas.
const REFRESH_KEY = 'cityfix.refreshToken';
let accessToken: string | null = null;

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export const tokenStorage = {
  getAccess: () => accessToken,
  getRefresh: () => safeGet(REFRESH_KEY),
  set(tokens: TokenPair) {
    accessToken = tokens.accessToken;
    try {
      localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    } catch {
      /* almacenamiento bloqueado: la sesión dura lo que dure la pestaña */
    }
  },
  clear() {
    accessToken = null;
    try {
      localStorage.removeItem(REFRESH_KEY);
    } catch {
      /* nada que limpiar */
    }
  },
};
