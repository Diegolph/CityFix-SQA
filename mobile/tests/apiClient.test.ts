import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient, NetworkError, type TokenStore } from '../src/services/apiClient';

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

function memoryTokens(access: string | null = 'a1', refresh: string | null = 'r1') {
  const state = { access, refresh };
  const store: TokenStore = {
    getAccess: async () => state.access,
    getRefresh: async () => state.refresh,
    save: async (a, r) => { state.access = a; state.refresh = r; },
    clear: async () => { state.access = null; state.refresh = null; },
  };
  return { state, store };
}

/** Servidor falso: solo acepta el access "a2", que entrega /auth/refresh. */
function server(refreshStatus = 200) {
  return vi.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith('/auth/refresh')) {
      await new Promise((r) => setTimeout(r, 5));
      return refreshStatus === 200 ? json(200, { accessToken: 'a2', refreshToken: 'r2' }) : json(refreshStatus, {});
    }
    const auth = (init.headers as Record<string, string>).Authorization;
    return auth === 'Bearer a2' ? json(200, { ok: true }) : json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } });
  });
}

const client = (fetchFn: unknown, tokens: TokenStore, onSessionExpired?: () => void) =>
  createApiClient({ baseUrl: 'http://api', tokens, fetchFn: fetchFn as typeof fetch, onSessionExpired });

describe('apiClient', () => {
  it('peticiones simultáneas con 401 comparten un solo refresh (la rotación no se rompe)', async () => {
    const fetchFn = server();
    const { state, store } = memoryTokens();
    const api = client(fetchFn, store);
    await Promise.all([api.request('/a'), api.request('/b'), api.request('/c')]);
    expect(fetchFn.mock.calls.filter(([u]) => u.endsWith('/auth/refresh'))).toHaveLength(1);
    expect(state.refresh).toBe('r2');
  });

  it('si el refresh es rechazado, borra tokens y avisa', async () => {
    const { state, store } = memoryTokens();
    const expired = vi.fn();
    await expect(client(server(401), store, expired).request('/a')).rejects.toBeInstanceOf(ApiError);
    expect(state.refresh).toBeNull();
    expect(expired).toHaveBeenCalledOnce();
  });

  it('un 429 o 500 al renovar conserva la sesión', async () => {
    for (const status of [429, 500]) {
      const { state, store } = memoryTokens();
      await expect(client(server(status), store).request('/a')).rejects.toMatchObject({ status });
      expect(state.refresh).toBe('r1');
    }
  });

  it('acepta 204, lee el mensaje de error de la API y distingue la falta de red', async () => {
    const { store } = memoryTokens();
    await expect(client(async () => json(204), store).request('/x', { method: 'DELETE' })).resolves.toBeUndefined();
    const bad = async () => json(400, { error: { code: 'VALIDATION_ERROR', message: 'Datos inválidos', details: { email: ['Correo inválido'] } } });
    await expect(client(bad, store).request('/x')).rejects.toThrow('Correo inválido');
    const offline = async () => { throw new TypeError('fetch failed'); };
    await expect(client(offline, store).request('/x')).rejects.toBeInstanceOf(NetworkError);
  });

  it('no fuerza Content-Type en multipart', async () => {
    const fetchFn = vi.fn(async (_url: string, _init: RequestInit) => json(200, {}));
    const api = client(fetchFn, memoryTokens().store);
    await api.request('/reports', { method: 'POST', body: new FormData() });
    await api.request('/x', { method: 'POST', body: { a: 1 } });
    expect(fetchFn.mock.calls[0][1].headers).not.toHaveProperty('Content-Type');
    expect(fetchFn.mock.calls[1][1].headers).toHaveProperty('Content-Type', 'application/json');
  });
});
