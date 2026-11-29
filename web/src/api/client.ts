import type { TokenPair } from '@cityfix/shared';
import { tokenStorage } from './tokenStorage';

export const API_URL: string = import.meta.env.VITE_API_URL ?? '';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Query = Record<string, string | number | undefined | null>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  /** false = no adjunta token ni intenta refresh (login, refresh, logout). */
  auth?: boolean;
}

let onSessionExpired: () => void = () => {};
export function setOnSessionExpired(fn: () => void) {
  onSessionExpired = fn;
}

// Una sola llamada a /auth/refresh compartida por todas las peticiones que fallen a la vez:
// el refresh token rota y reusarlo revocaría la sesión entera.
let refreshing: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const refreshToken = tokenStorage.getRefresh();
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      tokenStorage.clear();
      return false;
    }
    tokenStorage.set((await res.json()) as TokenPair);
    return true;
  } catch {
    return false;
  }
}

export function refreshSession(): Promise<boolean> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

function buildUrl(path: string, query?: Query) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const qs = params.toString();
  return `${API_URL}/api${path}${qs ? `?${qs}` : ''}`;
}

async function toError(res: Response): Promise<ApiError> {
  try {
    const json = (await res.json()) as { error?: { code: string; message: string; details?: Record<string, string[]> } };
    if (json.error) return new ApiError(res.status, json.error.code, json.error.message, json.error.details);
  } catch {
    /* cuerpo no JSON */
  }
  return new ApiError(res.status, 'HTTP_ERROR', `Error ${res.status}`);
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true } = opts;
  const isForm = body instanceof FormData;

  const send = (token: string | null) =>
    fetch(buildUrl(path, query), {
      method,
      headers: {
        ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });

  const usedToken = auth ? tokenStorage.getAccess() : null;
  let res = await send(usedToken);

  if (res.status === 401 && auth) {
    // Si otra petición ya renovó el token mientras esta estaba en vuelo, solo reintentamos.
    const current = tokenStorage.getAccess();
    const ok = current && current !== usedToken ? true : await refreshSession();
    if (!ok) {
      onSessionExpired();
      throw await toError(res);
    }
    res = await send(tokenStorage.getAccess());
    if (res.status === 401) onSessionExpired();
  }

  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const imageUrl = (path: string | null) => (path ? `${API_URL}${path}` : null);
