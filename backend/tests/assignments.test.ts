import { beforeAll, describe, expect, it } from 'vitest';
import { api, makeUser, resetDb } from './helpers';

type U = Awaited<ReturnType<typeof makeUser>>;

describe('historial de asignaciones', () => {
  let admin: U, op: U, op2: U, alice: U;
  let r1: string, r2: string;

  const assign = (id: string, assigneeId: string | null) =>
    api().patch(`/api/reports/${id}/assignee`).set(admin.auth).send({ assigneeId });
  const history = (id: string, u: U = admin) => api().get(`/api/reports/${id}/assignments`).set(u.auth);

  beforeAll(async () => {
    await resetDb();
    admin = await makeUser('ADMIN', 'admin@a.local');
    op = await makeUser('OPERATOR', 'op@a.local');
    op2 = await makeUser('OPERATOR', 'op2@a.local');
    alice = await makeUser('CITIZEN', 'alice@a.local');
    const cat = (await api().post('/api/categories').set(admin.auth).send({ name: 'Bache' })).body.id;
    const create = (title: string) =>
      api().post('/api/reports').set(alice.auth)
        .field('title', title).field('description', 'Descripción suficientemente larga').field('categoryId', cat);
    r1 = (await create('Uno')).body.id;
    r2 = (await create('Dos')).body.id;
  });

  it('registra cada cambio de responsable y no duplica si no cambia', async () => {
    await assign(r1, op.user.id);
    await assign(r1, op.user.id); // mismo responsable: sin entrada nueva
    await assign(r1, op2.user.id);
    await assign(r1, null);

    const res = await history(r1);
    expect(res.status).toBe(200);
    expect(res.body.map((h: { from: { id: string } | null; to: { id: string } | null }) => [h.from?.id ?? null, h.to?.id ?? null])).toEqual([
      [null, op.user.id],
      [op.user.id, op2.user.id],
      [op2.user.id, null],
    ]);
    expect(res.body[0]).toMatchObject({ reason: 'MANUAL', changedBy: { id: admin.user.id, name: 'admin' } });
  });

  it('solo personal del municipio ve el historial de asignaciones', async () => {
    expect((await api().get(`/api/reports/${r1}/assignments`)).status).toBe(401);
    expect((await history(r1, alice)).status).toBe(403);
    expect((await history(r1, op)).status).toBe(200);
    expect((await history('00000000-0000-4000-8000-000000000000')).status).toBe(404);
  });

  it('bajar a ciudadano deja constancia en cada reporte que tenía (ROLE_CHANGE)', async () => {
    await assign(r1, op.user.id);
    await assign(r2, op.user.id);

    expect((await api().patch(`/api/users/${op.user.id}/role`).set(admin.auth).send({ role: 'CITIZEN' })).status).toBe(200);

    for (const id of [r1, r2]) {
      expect((await api().get(`/api/reports/${id}`).set(admin.auth)).body.assignee).toBeNull();
      const last = (await history(id)).body.at(-1);
      expect(last).toMatchObject({ from: { id: op.user.id }, to: null, reason: 'ROLE_CHANGE', changedBy: { id: admin.user.id } });
    }
  });

  it('cambiar a otro rol que no es ciudadano no toca sus asignaciones', async () => {
    await assign(r2, op2.user.id);
    const before = (await history(r2)).body.length;
    expect((await api().patch(`/api/users/${op2.user.id}/role`).set(admin.auth).send({ role: 'ADMIN' })).status).toBe(200);
    expect((await api().get(`/api/reports/${r2}`).set(admin.auth)).body.assignee.id).toBe(op2.user.id);
    expect((await history(r2)).body).toHaveLength(before);
  });
});
