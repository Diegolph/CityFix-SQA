import { beforeAll, describe, expect, it } from 'vitest';
import { api, makeUser, resetDb } from './helpers';

type U = Awaited<ReturnType<typeof makeUser>>;
const MISSING = '00000000-0000-4000-8000-000000000000';

describe('asignación, rol operador, estadísticas y usuarios', () => {
  let admin: U, op: U, op2: U, alice: U;
  let catA: string, catB: string;
  let r1: string, r2: string;

  const create = (u: U, title: string, categoryId: string) =>
    api().post('/api/reports').set(u.auth)
      .field('title', title).field('description', 'Descripción suficientemente larga').field('categoryId', categoryId);

  beforeAll(async () => {
    await resetDb();
    admin = await makeUser('ADMIN', 'admin@t.local');
    op = await makeUser('OPERATOR', 'op@t.local');
    op2 = await makeUser('OPERATOR', 'op2@t.local');
    alice = await makeUser('CITIZEN', 'alice@t.local');
    catA = (await api().post('/api/categories').set(admin.auth).send({ name: 'Bache' })).body.id;
    catB = (await api().post('/api/categories').set(admin.auth).send({ name: 'Basura' })).body.id;
    await api().post('/api/categories').set(admin.auth).send({ name: 'Vacía' });
    r1 = (await create(alice, 'Bache uno', catA)).body.id;
    r2 = (await create(alice, 'Bache dos', catA)).body.id;
    await create(alice, 'Basura uno', catB);
  });

  it('un reporte nuevo no tiene responsable', async () => {
    const res = await api().get(`/api/reports/${r1}`).set(alice.auth);
    expect(res.body).toMatchObject({ assignee: null, status: 'OPEN' });
  });

  it('asignar: solo admin, solo a operador/admin, y se puede quitar', async () => {
    const assign = (u: U, assigneeId: string | null, id = r1) =>
      api().patch(`/api/reports/${id}/assignee`).set(u.auth).send({ assigneeId });

    expect((await api().patch(`/api/reports/${r1}/assignee`).send({ assigneeId: op.user.id })).status).toBe(401);
    expect((await assign(op, op.user.id)).status).toBe(403);
    expect((await assign(alice, op.user.id)).status).toBe(403);
    expect((await assign(admin, alice.user.id)).status).toBe(400);
    expect((await assign(admin, MISSING)).status).toBe(400);
    expect((await assign(admin, 'nope')).status).toBe(400);
    expect((await assign(admin, op.user.id, MISSING)).status).toBe(404);

    const ok = await assign(admin, op.user.id);
    expect(ok.status).toBe(200);
    expect(ok.body.assignee).toEqual({ id: op.user.id, name: 'op' });
    expect(ok.body.status).toBe('ASSIGNED');

    expect((await assign(admin, op2.user.id, r2)).status).toBe(200);
    expect((await assign(admin, null, r2)).body).toMatchObject({ assignee: null, status: 'OPEN' });
  });

  it('filtra por responsable y por sin asignar', async () => {
    const list = (q: string) => api().get(`/api/reports?assigneeId=${q}`).set(admin.auth);
    expect((await list(op.user.id)).body.meta.total).toBe(1);
    expect((await list('none')).body.meta.total).toBe(2);
    expect((await list('bogus')).status).toBe(400);
  });

  it('operador cambia el estado solo de sus reportes asignados', async () => {
    const patch = (u: U, id: string, status: string) =>
      api().patch(`/api/reports/${id}/status`).set(u.auth).send({ status });
    expect((await patch(op, r2, 'IN_PROGRESS')).status).toBe(403);
    expect((await patch(op2, r1, 'IN_PROGRESS')).status).toBe(403);

    const ok = await patch(op, r1, 'IN_PROGRESS');
    expect(ok.status).toBe(200);
    const hist = (await api().get(`/api/reports/${r1}/history`).set(op.auth)).body;
    expect(hist.at(-1)).toMatchObject({ from: 'ASSIGNED', to: 'IN_PROGRESS', changedBy: { id: op.user.id } });

    expect((await patch(admin, r2, 'REJECTED')).status).toBe(200); // admin: cualquiera
  });

  it('estadísticas: operador y admin sí, ciudadano no', async () => {
    expect((await api().get('/api/stats/reports-by-status')).status).toBe(401);
    expect((await api().get('/api/stats/reports-by-status').set(alice.auth)).status).toBe(403);

    const s = await api().get('/api/stats/reports-by-status').set(op.auth);
    expect(s.status).toBe(200);
    expect(s.body).toEqual({
      total: 3, unassigned: 2,
      byStatus: { OPEN: 1, ASSIGNED: 0, IN_PROGRESS: 1, RESOLVED: 0, REJECTED: 1 },
    });

    const c = await api().get('/api/stats/reports-by-category').set(admin.auth);
    expect(c.body).toEqual([
      { id: catA, name: 'Bache', count: 2 },
      { id: catB, name: 'Basura', count: 1 },
      expect.objectContaining({ name: 'Vacía', count: 0 }),
    ]);
  });

  it('usuarios: solo admin lista y filtra', async () => {
    expect((await api().get('/api/users').set(op.auth)).status).toBe(403);
    const all = await api().get('/api/users').set(admin.auth);
    expect(all.body.meta.total).toBe(4);
    expect(all.body.data[0]).not.toHaveProperty('passwordHash');

    const ops = await api().get('/api/users?role=OPERATOR').set(admin.auth);
    expect(ops.body.data.map((u: { email: string }) => u.email).sort()).toEqual(['op2@t.local', 'op@t.local']);
    expect((await api().get('/api/users?q=ALICE').set(admin.auth)).body.meta.total).toBe(1);
    expect((await api().get('/api/users?role=KING').set(admin.auth)).status).toBe(400);
  });

  it('cambiar rol: solo admin, no a sí mismo, y cierra las sesiones del usuario', async () => {
    const setRole = (u: U, id: string, role: string) => api().patch(`/api/users/${id}/role`).set(u.auth).send({ role });
    expect((await setRole(op, alice.user.id, 'OPERATOR')).status).toBe(403);
    expect((await setRole(admin, admin.user.id, 'CITIZEN')).status).toBe(400);
    expect((await setRole(admin, MISSING, 'OPERATOR')).status).toBe(404);
    expect((await setRole(admin, alice.user.id, 'BOSS')).status).toBe(400);

    const login = await api().post('/api/auth/login').send({ email: 'alice@t.local', password: 'Password123' });
    const res = await setRole(admin, alice.user.id, 'OPERATOR');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: alice.user.id, role: 'OPERATOR' });

    // su refresh token anterior ya no sirve; al volver a entrar recibe el rol nuevo
    expect((await api().post('/api/auth/refresh').send({ refreshToken: login.body.refreshToken })).status).toBe(401);
    const again = await api().post('/api/auth/login').send({ email: 'alice@t.local', password: 'Password123' });
    expect(again.body.user.role).toBe('OPERATOR');
  });
});
