import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { api, makeUser, resetDb } from './helpers';

describe('regresiones', () => {
  beforeAll(resetDb);
  afterAll(() => prisma.$disconnect());

  it('bajar a ciudadano quita sus asignaciones y ya no puede cambiar estados', async () => {
    const admin = await makeUser('ADMIN', 'admin@r.local');
    const op = await makeUser('OPERATOR', 'op@r.local');
    const cat = await prisma.category.create({ data: { name: 'Bache' } });
    const report = await prisma.report.create({
      data: { title: 'Bache', description: 'Bache profundo', categoryId: cat.id, authorId: admin.user.id, assigneeId: op.user.id },
    });

    const res = await api().patch(`/api/users/${op.user.id}/role`).set(admin.auth).send({ role: 'CITIZEN' });
    expect(res.status).toBe(200);
    expect((await prisma.report.findUnique({ where: { id: report.id } }))?.assigneeId).toBeNull();
    // el access token viejo todavía dice OPERATOR, pero ya no tiene el reporte
    const patch = await api().patch(`/api/reports/${report.id}/status`).set(op.auth).send({ status: 'RESOLVED' });
    expect(patch.status).toBe(403);
  });

  it('registros simultáneos con el mismo email: uno 201 y el resto 409, nunca 500', async () => {
    const body = { name: 'Dup', email: 'dup@r.local', password: 'Password123' };
    const results = await Promise.all(Array.from({ length: 5 }, () => api().post('/api/auth/register').send(body)));
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409]);
  });
});
