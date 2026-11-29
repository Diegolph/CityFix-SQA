import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request, setOnSessionExpired } from '../src/api/client';
import { tokenStorage } from '../src/api/tokenStorage';

const json = (status: number, body: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('api client', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    tokenStorage.set({ accessToken: 'old-access', refreshToken: 'refresh-1' });
  });

  it('adjunta el Bearer token y arma el query string sin valores vacíos', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { ok: true }));
    await request('/reports', { query: { status: 'PENDING', q: '', page: 2 } });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/reports?status=PENDING&page=2');
    expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer old-access');
  });

  it('comparte un solo /auth/refresh entre peticiones concurrentes con 401', async () => {
    fetchMock.mockImplementation(async (url, init) => {
      const auth = (init?.headers as Record<string, string>)?.Authorization;
      if (String(url).endsWith('/auth/refresh')) return json(200, { accessToken: 'new-access', refreshToken: 'refresh-2' });
      return auth === 'Bearer new-access' ? json(200, { ok: true }) : json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } });
    });

    await Promise.all([request('/a'), request('/b'), request('/c')]);

    const refreshCalls = fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/auth/refresh'));
    expect(refreshCalls).toHaveLength(1);
    expect(tokenStorage.getRefresh()).toBe('refresh-2');
    expect(tokenStorage.getAccess()).toBe('new-access');
  });

  it('si el refresh falla limpia tokens y avisa que la sesión expiró', async () => {
    const expired = vi.fn();
    setOnSessionExpired(expired);
    fetchMock.mockImplementation(async (url) =>
      String(url).endsWith('/auth/refresh')
        ? json(401, { error: { code: 'UNAUTHORIZED', message: 'revocado' } })
        : json(401, { error: { code: 'UNAUTHORIZED', message: 'expirado' } }),
    );

    await expect(request('/reports')).rejects.toBeInstanceOf(ApiError);
    expect(expired).toHaveBeenCalledOnce();
    expect(tokenStorage.getRefresh()).toBeNull();
  });

  it('convierte el formato de error de la API en ApiError', async () => {
    fetchMock.mockResolvedValueOnce(json(409, { error: { code: 'CONFLICT', message: 'Categoría duplicada' } }));
    await expect(request('/categories', { method: 'POST', body: { name: 'x' } })).rejects.toMatchObject({
      status: 409, code: 'CONFLICT', message: 'Categoría duplicada',
    });
  });

  it('devuelve undefined en 204', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(request('/reports/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});
