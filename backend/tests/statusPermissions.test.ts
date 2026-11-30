import type { StatusHistoryDto } from '@cityfix/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { api, makeUser, resetDb } from './helpers';

type U = Awaited<ReturnType<typeof makeUser>>;
const MISSING = '00000000-0000-4000-8000-000000000000';

describe('estado ASSIGNED y permisos del plan', () => {
  let admin: U, op: U, alice: U, bob: U;
  let categoryId: string;

  const create = (u: U) =>
    api().post('/api/reports').set(u.auth)
      .field('title', 'Fuga de agua').field('description', 'Descripción suficientemente larga').field('categoryId', categoryId);
  const assign = (id: string, assigneeId: string | null) =>
    api().patch(`/api/reports/${id}/assignee`).set(admin.auth).send({ assigneeId });
  const setStatus = (id: string, status: string, u: U = admin) =>
    api().patch(`/api/reports/${id}/status`).set(u.auth).send({ status });
  const steps = async (id: string) =>
    ((await api().get(`/api/reports/${id}/history`).set(admin.auth)).body as StatusHistoryDto[]).map((h) => [h.from, h.to]);

  beforeAll(async () => {
    await resetDb();
    admin = await makeUser('ADMIN', 'admin@s.local');
    op = await makeUser('OPERATOR', 'op@s.local');
    alice = await makeUser('CITIZEN', 'alice@s.local');
    bob = await makeUser('CITIZEN', 'bob@s.local');
    categoryId = (await api().post('/api/categories').set(admin.auth).send({ name: 'Agua' })).body.id;
  });
  afterAll(() => prisma.$disconnect());

  it('asignar y desasignar mueven el estado entre OPEN y ASSIGNED con historial', async () => {
    const { id } = (await create(alice)).body;
    expect((await assign(id, op.user.id)).body.status).toBe('ASSIGNED');
    expect((await assign(id, admin.user.id)).body.status).toBe('ASSIGNED'); // reasignar no agrega estado
    expect((await assign(id, null)).body.status).toBe('OPEN');
    expect(await steps(id)).toEqual([[null, 'OPEN'], ['OPEN', 'ASSIGNED'], ['ASSIGNED', 'OPEN']]);
  });

  it('cambiar o quitar el responsable no altera un reporte ya en proceso', async () => {
    const { id } = (await create(alice)).body;
    await assign(id, op.user.id);
    expect((await setStatus(id, 'IN_PROGRESS', op)).status).toBe(200);
    expect((await assign(id, null)).body.status).toBe('IN_PROGRESS');
  });

  it('PATCH status: ASSIGNED exige responsable y OPEN exige no tenerlo', async () => {
    const { id } = (await create(alice)).body;
    expect((await setStatus(id, 'ASSIGNED')).status).toBe(400);
    await assign(id, op.user.id);
    expect((await setStatus(id, 'OPEN')).status).toBe(400);
    expect((await setStatus(id, 'IN_PROGRESS')).status).toBe(200);
    expect((await setStatus(id, 'ASSIGNED')).status).toBe(200);
    expect((await setStatus(id, 'PENDING')).status).toBe(400);
  });

  it('bajar al responsable a ciudadano reabre solo lo que estaba ASSIGNED', async () => {
    const temp = await makeUser('OPERATOR', 'temp@s.local');
    const assigned = (await create(alice)).body.id;
    const working = (await create(alice)).body.id;
    await assign(assigned, temp.user.id);
    await assign(working, temp.user.id);
    await setStatus(working, 'IN_PROGRESS');

    await api().patch(`/api/users/${temp.user.id}/role`).set(admin.auth).send({ role: 'CITIZEN' });

    const get = async (id: string) => (await api().get(`/api/reports/${id}`).set(admin.auth)).body;
    expect(await get(assigned)).toMatchObject({ status: 'OPEN', assignee: null });
    expect(await get(working)).toMatchObject({ status: 'IN_PROGRESS', assignee: null });
    expect((await steps(assigned)).at(-1)).toEqual(['ASSIGNED', 'OPEN']);
  });

  it('las lecturas requieren sesión; uploads, geo y health no', async () => {
    const { id } = (await create(alice)).body;
    for (const path of ['/reports', '/reports/map', `/reports/${id}`, `/reports/${id}/comments`, `/reports/${id}/history`, '/categories']) {
      expect([path, (await api().get(`/api${path}`)).status]).toEqual([path, 401]);
    }
    expect((await api().get('/api/geo/municipalities')).status).toBe(200);
    expect((await api().get('/api/health')).status).toBe(200);
    expect((await api().get('/uploads/no-existe.png')).status).toBe(404);
  });

  it('historial: operador, admin o el autor', async () => {
    const { id } = (await create(alice)).body;
    const history = (u: U, report = id) => api().get(`/api/reports/${report}/history`).set(u.auth);
    expect((await history(alice)).status).toBe(200);
    expect((await history(op)).status).toBe(200);
    expect((await history(admin)).status).toBe(200);
    expect((await history(bob)).status).toBe(403);
    expect((await history(admin, MISSING)).status).toBe(404);
  });

  it('solo un ciudadano crea reportes', async () => {
    expect((await create(admin)).status).toBe(403);
    expect((await create(op)).status).toBe(403);
    expect((await create(alice)).status).toBe(201);
  });
});
