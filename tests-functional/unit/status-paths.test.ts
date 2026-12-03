import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role, UpdateStatusDto } from '@cityfix/shared';
import cfg from '../../metrics-static/reports/cfg/change-status.json';

const repo = vi.hoisted(() => ({ findById: vi.fn(), changeStatus: vi.fn() }));
vi.mock('../../backend/src/repositories/report.repo', () => ({ reportRepo: repo }));
import { reportService } from '../../backend/src/services/report.service';
const date = new Date('2026-12-02T12:00:00Z');
function report(current: string, assignee: string | null) {
  return { id: 'report-1', title: 'Bache', description: 'Descripción de prueba', imageUrl: null,
    latitude: 17, longitude: -96, status: current,
    category: { id: 'cat-1', name: 'Bache' }, author: { id: 'citizen-1', name: 'Ciudadano' },
    assignee: assignee === null ? null : { id: assignee, name: 'Responsable' },
    _count: { comments: 2 }, createdAt: date, updatedAt: date };
}
beforeEach(() => { vi.resetAllMocks(); });
describe('changeStatus: casos del CFG sobre el servicio real', () => {
  for (const item of cfg.cases) {
    const input = item.input;
    it(`${item.id}: ${input.role}, ${input.current}→${input.target}, responsable=${input.assignee}`, async () => {
      repo.findById.mockResolvedValue(report(input.current, input.assignee));
      repo.changeStatus.mockResolvedValue(report(input.target, input.assignee));
      const operation = reportService.changeStatus('report-1', { status: input.target } as UpdateStatusDto,
        { id: input.actor, role: input.role as Role });
      if (String(item.expected).startsWith('throw')) {
        const status = Number(String(item.expected).split(' ')[1]);
        const message = status === 403 ? 'Este reporte no está asignado a ti'
          : String(item.expected).endsWith('same') ? 'El reporte ya tiene ese estado'
          : String(item.expected).endsWith('need assignee') ? 'Asigna un responsable para marcarlo como asignado'
          : 'Quita el responsable para reabrir el reporte';
        await expect(operation).rejects.toMatchObject({ statusCode: status, message });
        expect(repo.changeStatus).not.toHaveBeenCalled();
      } else {
        const expected = report(input.target, input.assignee);
        const { _count, ...dto } = expected;
        await expect(operation).resolves.toEqual({ ...dto,
          commentsCount: _count.comments, createdAt: date.toISOString(), updatedAt: date.toISOString() });
        expect(repo.changeStatus).toHaveBeenCalledOnce();
        expect(repo.changeStatus).toHaveBeenCalledWith('report-1', input.current, input.target, input.actor);
      }
      expect(repo.findById).toHaveBeenCalledOnce();
      expect(repo.findById).toHaveBeenCalledWith('report-1');
    });
  }
  it('CS-EXTRA-01: reporte inexistente → 404, sin escritura', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(reportService.changeStatus('missing', {status:'RESOLVED'}, {id:'admin',role:'ADMIN'})).rejects.toMatchObject({statusCode:404});
    expect(repo.changeStatus).not.toHaveBeenCalled();
  });
  it('CS-EXTRA-02: fallo de lectura se propaga sin escritura', async () => {
    const failure = new Error('read unavailable'); repo.findById.mockRejectedValue(failure);
    await expect(reportService.changeStatus('report-1',{status:'RESOLVED'},{id:'admin',role:'ADMIN'})).rejects.toBe(failure);
    expect(repo.changeStatus).not.toHaveBeenCalled();
  });
  it('CS-EXTRA-03: fallo de escritura se propaga', async () => {
    const failure = new Error('write unavailable');
    repo.findById.mockResolvedValue(report('OPEN',null)); repo.changeStatus.mockRejectedValue(failure);
    await expect(reportService.changeStatus('report-1',{status:'RESOLVED'},{id:'admin',role:'ADMIN'})).rejects.toBe(failure);
  });
});
