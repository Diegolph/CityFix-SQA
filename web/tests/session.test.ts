import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore } from '../src/store';
import { NOT_STAFF, login, sessionExpired } from '../src/store/sessionSlice';

const user = (role: 'ADMIN' | 'OPERATOR' | 'CITIZEN') => ({ id: 'u1', name: 'Ana', email: 'a@b.c', role, createdAt: '' });
const authRes = (role: 'ADMIN' | 'OPERATOR' | 'CITIZEN') =>
  new Response(JSON.stringify({ user: user(role), accessToken: 'a', refreshToken: 'r'.repeat(30) }), { status: 200 });

describe('session slice', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('un admin inicia sesión', async () => {
    fetchMock.mockResolvedValueOnce(authRes('ADMIN'));
    const store = createStore();
    await store.dispatch(login({ email: 'a@b.c', password: 'x' }));
    expect(store.getState().session).toMatchObject({ status: 'authenticated', user: { role: 'ADMIN' }, error: null });
  });

  it('un operador también entra', async () => {
    fetchMock.mockResolvedValueOnce(authRes('OPERATOR'));
    const store = createStore();
    await store.dispatch(login({ email: 'a@b.c', password: 'x' }));
    expect(store.getState().session).toMatchObject({ status: 'authenticated', user: { role: 'OPERATOR' } });
  });

  it('rechaza a un ciudadano y cierra su sesión', async () => {
    fetchMock.mockResolvedValueOnce(authRes('CITIZEN')).mockResolvedValueOnce(new Response(null, { status: 204 }));
    const store = createStore();
    await store.dispatch(login({ email: 'a@b.c', password: 'x' }));
    expect(store.getState().session).toMatchObject({ user: null, error: NOT_STAFF });
    expect(String(fetchMock.mock.calls[1]![0])).toMatch(/\/auth\/logout$/);
  });

  it('muestra mensaje claro con credenciales incorrectas', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'x' } }), { status: 401 }));
    const store = createStore();
    await store.dispatch(login({ email: 'a@b.c', password: 'x' }));
    expect(store.getState().session.error).toBe('Correo o contraseña incorrectos.');
  });

  it('sessionExpired deja la sesión anónima', () => {
    const store = createStore();
    store.dispatch(sessionExpired());
    expect(store.getState().session).toMatchObject({ status: 'anonymous', user: null });
  });
});
