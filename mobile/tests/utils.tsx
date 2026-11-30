import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import App from '../App';
import { SESSION_USER_KEY } from '../src/services/session';
import { tokenStore } from '../src/services/tokenStorage';
import type { Category, MunicipalitiesDto, Report, Role, User } from '../src/types';

export interface Call { method: string; path: string; query: string; body: unknown; params: string[] }
type Res = { status?: number; body?: unknown };
type Handler = Res | ((c: Call) => Res);

/** Reemplaza fetch. Llaves "MÉTODO /ruta/:param" sin /api; lo no definido responde 404. */
export function mockApi(routes: Record<string, Handler>) {
  const calls: Call[] = [];
  const server = { offline: false };
  globalThis.fetch = jest.fn(async (input: unknown, init?: { method?: string; body?: unknown }) => {
    if (server.offline) throw new TypeError('Network request failed');
    const [url, query = ''] = String(input).split('?');
    const path = url.slice(url.indexOf('/api') + 4);
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body;
    let res: Res = { status: 404, body: { error: { code: 'NOT_FOUND', message: `Sin mock: ${method} ${path}` } } };
    let params: string[] = [];
    for (const [key, handler] of Object.entries(routes)) {
      const [m, pattern] = key.split(' ');
      const match = m === method && path.match(new RegExp(`^${pattern.replace(/:[^/]+/g, '([^/]+)')}$`));
      if (!match) continue;
      params = match.slice(1);
      res = typeof handler === 'function' ? handler({ method, path, query, body, params }) : handler;
      break;
    }
    calls.push({ method, path, query, body, params });
    const status = res.status ?? 200;
    return { ok: status < 400, status, json: async () => res.body };
  }) as unknown as typeof fetch;
  return { calls, server, find: (method: string, path: string) => calls.filter((c) => c.method === method && c.path === path) };
}

export const ok = (body: unknown): Res => ({ body });
export const fail = (status: number, message: string): Res => ({ status, body: { error: { code: 'ERROR', message } } });
export const paged = <T,>(data: T[], totalPages = 1, page = 1) =>
  ({ data, meta: { page, limit: 20, total: data.length, totalPages } });

export const user = (role: Role, id: string, name: string): User =>
  ({ id, name, email: `${id}@t.local`, role, createdAt: '2026-11-01T10:00:00.000Z' });
export const ADMIN = user('ADMIN', 'admin', 'Ada Admin');
export const OPERATOR = user('OPERATOR', 'op', 'Omar Operador');
export const CITIZEN = user('CITIZEN', 'ana', 'Ana Ciudadana');

export const CATEGORIES: Category[] = [{ id: 'c1', name: 'Bache' }, { id: 'c2', name: 'Alumbrado' }];

export const report = (p: Partial<Report> = {}): Report => ({
  id: 'r1', title: 'Bache en Juárez', description: 'Bache profundo frente al parque', imageUrl: null,
  latitude: 17.06, longitude: -96.72, status: 'OPEN', category: CATEGORIES[0], author: { id: 'ana', name: 'Ana' },
  assignee: null, commentsCount: 0, createdAt: '2026-11-01T10:00:00.000Z', updatedAt: '2026-11-02T10:00:00.000Z', ...p,
});

const square = (name: string, osmId: number, lng: number, lat: number) => ({
  type: 'Feature' as const,
  properties: { name, osmId, center: [lat, lng] as [number, number] },
  geometry: {
    type: 'Polygon' as const,
    coordinates: [[[lng - 0.05, lat - 0.05], [lng + 0.05, lat - 0.05], [lng + 0.05, lat + 0.05], [lng - 0.05, lat + 0.05], [lng - 0.05, lat - 0.05]]],
  },
});

export const GEO: MunicipalitiesDto = {
  type: 'FeatureCollection',
  attribution: 'Límites OSM',
  features: [square('Centro', 1, -96.72, 17.06), square('Oriente', 2, -96.5, 17.06)],
};

/** Rutas que casi todas las pantallas necesitan. */
export const baseRoutes = (me: User, reports: Report[] = [report()]): Record<string, Handler> => ({
  'GET /auth/me': ok(me),
  'GET /reports': ok(paged(reports)),
  'GET /reports/map': ok(reports),
  'GET /categories': ok(CATEGORIES),
  'GET /geo/municipalities': ok(GEO),
  'GET /stats/reports-by-status': ok({ total: 9, unassigned: 4, byStatus: { OPEN: 4, ASSIGNED: 2, IN_PROGRESS: 1, RESOLVED: 1, REJECTED: 1 } }),
  'GET /stats/reports-by-category': ok([{ id: 'c1', name: 'Bache', count: 7 }, { id: 'c2', name: 'Alumbrado', count: 2 }]),
  'GET /users': (c) => ok(paged(c.query.includes('role=ADMIN') ? [ADMIN] : c.query.includes('role=OPERATOR') ? [OPERATOR] : [ADMIN, OPERATOR, CITIZEN])),
});

export async function resetDevice() {
  await AsyncStorage.clear();
  await tokenStore.clear();
}

/** Monta la app completa, con sesión guardada si se pasa un usuario. */
export async function renderApp(me?: User) {
  if (me) {
    await tokenStore.save('access', 'refresh');
    await AsyncStorage.setItem(SESSION_USER_KEY, JSON.stringify(me));
  }
  return render(<App />);
}

export const press = async (text: string | RegExp) => fireEvent.press(await screen.findByText(text));
export const pressLabel = async (label: string | RegExp) => fireEvent.press(await screen.findByLabelText(label));
