import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore } from '../src/store';
import { homeFor, login, register, sessionExpired } from '../src/store/sessionSlice';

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

  it('un ciudadano también inicia sesión y va a sus reportes', async () => {
    fetchMock.mockResolvedValueOnce(authRes('CITIZEN'));
    const store = createStore();
    await store.dispatch(login({ email: 'a@b.c', password: 'x' }));
    const { user, status } = store.getState().session;
    expect(status).toBe('authenticated');
    expect(homeFor(user)).toBe('/mis-reportes');
    expect(homeFor({ ...user!, role: 'OPERATOR' })).toBe('/');
  });

  it('registrarse deja la sesión iniciada; correo repetido da mensaje claro', async () => {
    fetchMock.mockResolvedValueOnce(authRes('CITIZEN'));
    const store = createStore();
    await store.dispatch(register({ name: 'Ana', email: 'a@b.c', password: 'Password123' }));
    expect(store.getState().session).toMatchObject({ status: 'authenticated', user: { role: 'CITIZEN' } });
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/auth\/register$/);

    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: 'CONFLICT', message: 'x' } }), { status: 409 }));
    const other = createStore();
    await other.dispatch(register({ name: 'Ana', email: 'a@b.c', password: 'Password123' }));
    expect(other.getState().session.error).toBe('Ese correo ya está registrado.');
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
