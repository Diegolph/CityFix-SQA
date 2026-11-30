import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { api, makeUser, PNG, resetDb } from './helpers';

describe('regresiones', () => {
  beforeAll(resetDb);
  afterAll(() => prisma.$disconnect());

  it('entrega los límites municipales como GeoJSON', async () => {
    const res = await api().get('/api/geo/municipalities');
    expect(res.status).toBe(200);
    expect(res.body.features).toHaveLength(15);
    expect(res.body.features[0].properties.name).toBe('Oaxaca de Juárez');
  });

  it('el mapa solo trae reportes con ubicación y respeta los filtros', async () => {
    const a = await makeUser('CITIZEN', 'map@r.local');
    const cat = await prisma.category.create({ data: { name: 'Mapa' } });
    const base = { description: 'Descripción de prueba', categoryId: cat.id, authorId: a.user.id };
    await prisma.report.create({ data: { ...base, title: 'Con punto', latitude: 17.06, longitude: -96.72 } });
    await prisma.report.create({ data: { ...base, title: 'Sin punto' } });

    const res = await api().get(`/api/reports/map?categoryId=${cat.id}`).set(a.auth);
    expect(res.status).toBe(200);
    expect(res.body.map((r: { title: string }) => r.title)).toEqual(['Con punto']);
    expect((await api().get(`/api/reports/map?categoryId=${cat.id}&status=RESOLVED`).set(a.auth)).body).toEqual([]);
    expect((await api().get('/api/reports/map?status=NOPE').set(a.auth)).status).toBe(400);
  });

  it('reintentar con el mismo clientId no duplica el reporte; otro usuario sí crea el suyo', async () => {
    const a = await makeUser('CITIZEN', 'idem-a@r.local');
    const b = await makeUser('CITIZEN', 'idem-b@r.local');
    const cat = await prisma.category.create({ data: { name: 'Idempotencia' } });
    const clientId = '11111111-1111-4111-8111-111111111111';
    const send = (u: typeof a) =>
      api().post('/api/reports').set(u.auth).field('title', 'Offline')
        .field('description', 'Creado sin conexión').field('categoryId', cat.id).field('clientId', clientId);

    const first = await send(a);
    const retry = await send(a);
    expect(first.status).toBe(201);
    expect(retry.body.id).toBe(first.body.id);
    expect((await send(b)).body.id).not.toBe(first.body.id);
    expect(await prisma.report.count({ where: { categoryId: cat.id } })).toBe(2);
  });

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

  it('GET /api/health verifica conectividad con la base de datos', async () => {
    const ok = await api().get('/api/health');
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ status: 'ok' });

    const spy = vi.spyOn(prisma, '$queryRaw').mockRejectedValueOnce(new Error('db unavailable'));
    try {
      const fail = await api().get('/api/health');
      expect(fail.status).toBe(503);
      expect(fail.body).toEqual({ status: 'error', message: 'Database unavailable' });
    } finally {
      spy.mockRestore();
    }
  });

  it('coordenadas opcionales/pareadas y validación de formulario en reportes', async () => {
    const citizen = await makeUser('CITIZEN', 'coords@r.local');
    const cat = await prisma.category.create({ data: { name: 'Coordenadas' } });

    const emptyCoords = await api()
      .post('/api/reports')
      .set(citizen.auth)
      .field('title', 'Sin coordenadas')
      .field('description', 'Descripción suficientemente larga')
      .field('categoryId', cat.id)
      .field('latitude', '')
      .field('longitude', '');
    expect(emptyCoords.status).toBe(201);
    expect(emptyCoords.body.latitude).toBeNull();
    expect(emptyCoords.body.longitude).toBeNull();

    const partialCreate = await api()
      .post('/api/reports')
      .set(citizen.auth)
      .field('title', 'Solo latitud')
      .field('description', 'Descripción suficientemente larga')
      .field('categoryId', cat.id)
      .field('latitude', '17.0607');
    expect(partialCreate.status).toBe(400);
    expect(partialCreate.body.error.code).toBe('VALIDATION_ERROR');

    const reportId = emptyCoords.body.id as string;

    const emptyUpdate = await api().put(`/api/reports/${reportId}`).set(citizen.auth).send({});
    expect(emptyUpdate.status).toBe(400);
    expect(emptyUpdate.body.error.details._form).toContain('Nada que actualizar');

    const partialUpdate = await api().put(`/api/reports/${reportId}`).set(citizen.auth).send({ latitude: 17.06 });
    expect(partialUpdate.status).toBe(400);

    const setCoords = await api()
      .put(`/api/reports/${reportId}`)
      .set(citizen.auth)
      .send({ latitude: 17.0607, longitude: -96.7253 });
    expect(setCoords.status).toBe(200);
    expect(setCoords.body.latitude).toBe(17.0607);
    expect(setCoords.body.longitude).toBe(-96.7253);

    const partialClear = await api().put(`/api/reports/${reportId}`).set(citizen.auth).send({ latitude: null });
    expect(partialClear.status).toBe(400);

    const clearCoords = await api()
      .put(`/api/reports/${reportId}`)
      .set(citizen.auth)
      .send({ latitude: null, longitude: null });
    expect(clearCoords.status).toBe(200);
    expect(clearCoords.body.latitude).toBeNull();
    expect(clearCoords.body.longitude).toBeNull();
  });

  it('/uploads sirve archivos con Cache-Control immutable', async () => {
    const citizen = await makeUser('CITIZEN', 'uploads@r.local');
    const cat = await prisma.category.create({ data: { name: 'Uploads' } });

    const created = await api()
      .post('/api/reports')
      .set(citizen.auth)
      .field('title', 'Con imagen cacheable')
      .field('description', 'Descripción suficientemente larga')
      .field('categoryId', cat.id)
      .attach('image', PNG, { filename: 'cache.png', contentType: 'image/png' });
    expect(created.status).toBe(201);

    const fileRes = await api().get(created.body.imageUrl);
    expect(fileRes.status).toBe(200);
    expect(fileRes.headers['cache-control']).toContain('immutable');

    expect((await api().delete(`/api/reports/${created.body.id}`).set(citizen.auth)).status).toBe(204);
  });
});
