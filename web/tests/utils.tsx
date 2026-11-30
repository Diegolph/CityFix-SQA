import type { ReactElement } from 'react';
import { vi } from 'vitest';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { CategoryDto, Paginated, ReportDto, Role, UserDto } from '@cityfix/shared';
import { createStore } from '../src/store';
import { login } from '../src/store/sessionSlice';

// ---------- API falsa ----------
export interface Call { method: string; path: string; query: URLSearchParams; body: unknown; params: string[] }
type Res = { status?: number; body?: unknown };
type Handler = Res | ((c: Call) => Res);

/** Reemplaza fetch. Las llaves son "MÉTODO /ruta/:param" (sin /api). Lo que no esté definido responde 404. */
export function mockApi(routes: Record<string, Handler>) {
  const calls: Call[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body;
    for (const [key, handler] of Object.entries(routes)) {
      const [m, pattern] = key.split(' ');
      const match = method === m && path.match(new RegExp(`^${pattern!.replace(/:[^/]+/g, '([^/]+)')}$`));
      if (!match) continue;
      const call = { method, path, query: url.searchParams, body, params: match.slice(1) };
      calls.push(call);
      const res = typeof handler === 'function' ? handler(call) : handler;
      const status = res.status ?? 200;
      return new Response(status === 204 ? null : JSON.stringify(res.body ?? null), { status });
    }
    calls.push({ method, path, query: url.searchParams, body, params: [] });
    return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: `Sin mock: ${method} ${path}` } }), { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, find: (method: string, path: string) => calls.filter((c) => c.method === method && c.path === path) };
}

export const ok = (body: unknown): Res => ({ body });
export const apiError = (status: number, code: string, message = code): Res => ({ status, body: { error: { code, message } } });
export const paged = <T,>(data: T[], total = data.length): Paginated<T> =>
  ({ data, meta: { page: 1, limit: 20, total, totalPages: Math.max(1, Math.ceil(total / 20)) } });

// ---------- Datos ----------
export const user = (role: Role, id = role.toLowerCase(), name = id): UserDto =>
  ({ id, name, email: `${id}@t.local`, role, createdAt: '2026-11-01T10:00:00.000Z' });
export const ADMIN = user('ADMIN', 'admin', 'Admin');
export const OPERATOR = user('OPERATOR', 'op', 'Operador');
export const CITIZEN = user('CITIZEN', 'ana', 'Ana');

export const CATEGORIES: CategoryDto[] = [{ id: 'c1', name: 'Bache' }, { id: 'c2', name: 'Alumbrado' }];

/** Dos "municipios" cuadrados: Centro contiene el punto por defecto de `report()`. */
const square = (name: string, lng: number, lat: number) => ({
  type: 'Feature' as const,
  properties: { name, osmId: 1, center: [lat, lng] as [number, number] },
  geometry: { type: 'Polygon' as const, coordinates: [[[lng - 0.05, lat - 0.05], [lng + 0.05, lat - 0.05], [lng + 0.05, lat + 0.05], [lng - 0.05, lat + 0.05], [lng - 0.05, lat - 0.05]]] },
});
export const MUNICIPALITIES = {
  type: 'FeatureCollection' as const,
  attribution: 'OpenStreetMap',
  features: [square('Centro', -96.72, 17.06), square('Norte', -96.72, 17.2)],
};

export const report = (p: Partial<ReportDto> = {}): ReportDto => ({
  id: 'r1', title: 'Bache en Av. Juárez', description: 'Bache profundo frente al parque', imageUrl: null,
  latitude: 17.066, longitude: -96.723, status: 'OPEN', category: { id: 'c1', name: 'Bache' },
  author: { id: 'ana', name: 'Ana' }, assignee: null, commentsCount: 0,
  createdAt: '2026-11-20T10:00:00.000Z', updatedAt: '2026-11-21T10:00:00.000Z', ...p,
});

// ---------- Render ----------
function LocationProbe() {
  const l = useLocation();
  return <div data-testid="location">{l.pathname + l.search}</div>;
}

/** Monta `ui` en `path` con sesión, React Query y router. Cualquier otra ruta muestra su URL en data-testid="location". */
export function renderPage(ui: ReactElement, opts: { path: string; url?: string; as?: UserDto | null }) {
  const store = createStore();
  if (opts.as !== null) store.dispatch(login.fulfilled(opts.as ?? ADMIN, '', { email: '', password: '' }));
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const utils = render(
    <Provider store={store}>
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[opts.url ?? opts.path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path={opts.path} element={ui} />
            <Route path="*" element={<LocationProbe />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
  return { ...utils, store, qc };
}
