import { areas, contains, municipalityOf, regionOf } from '../src/lib/geo';
import { selectableStatuses, statusOf } from '../src/lib/format';
import { ageLabel, countByStatus, filterReports, summarize } from '../src/lib/mapData';
import { can, isStaff } from '../src/lib/permissions';
import { query } from '../src/services/reports.service';
import type { MunicipalityFeature, Report } from '../src/types';
import { ADMIN, CITIZEN, GEO, OPERATOR, report } from './utils';

describe('geometría municipal', () => {
  const holed: MunicipalityFeature = {
    type: 'Feature',
    properties: { name: 'Con hueco', osmId: 3, center: [0, 0] },
    geometry: {
      type: 'MultiPolygon',
      coordinates: [[
        [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]],
        [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]],
      ]],
    },
  };

  it('convierte [lng, lat] y respeta huecos', () => {
    expect(areas(holed)[0].outer[1]).toEqual({ latitude: 0, longitude: 10 });
    expect(areas(holed)[0].holes).toHaveLength(1);
    expect(contains(holed, { latitude: 1, longitude: 1 })).toBe(true);
    expect(contains(holed, { latitude: 5, longitude: 5 })).toBe(false);
    expect(contains(holed, { latitude: 20, longitude: 1 })).toBe(false);
  });

  it('identifica el municipio y encuadra', () => {
    expect(municipalityOf(GEO, { latitude: 17.06, longitude: -96.5 })).toBe('Oriente');
    expect(municipalityOf(GEO, { latitude: 0, longitude: 0 })).toBeNull();
    expect(municipalityOf(null, { latitude: 0, longitude: 0 })).toBeNull();
    expect(regionOf(holed)).toMatchObject({ latitude: 5, longitude: 5 });
  });
});

describe('estados y permisos', () => {
  it('normaliza estados antiguos y limita los seleccionables', () => {
    expect(statusOf('PENDING')).toBe('OPEN');
    expect(selectableStatuses('OPEN', false)).not.toContain('ASSIGNED');
    expect(selectableStatuses('ASSIGNED', true)).not.toContain('OPEN');
  });

  it('cuenta y filtra', () => {
    const list: Report[] = [report({ status: 'ASSIGNED', assignee: { id: 'op', name: 'O' } }), report({ id: '2', status: 'RESOLVED' })];
    expect(countByStatus(list)).toMatchObject({ ASSIGNED: 1, RESOLVED: 1 });
    expect(summarize(list, Date.parse('2026-11-20T00:00:00Z'))).toMatchObject({ total: 2, open: 1, unassigned: 0, stale: 1 });
    expect(filterReports(list, { assigneeId: 'none' })).toHaveLength(1);
    expect(filterReports(list, { assigneeId: 'op', status: 'ASSIGNED', categoryId: 'c1', authorId: 'ana' })).toHaveLength(1);
    expect(ageLabel(new Date().toISOString())).toBe('hoy');
    expect(ageLabel('2026-11-01T00:00:00Z', Date.parse('2026-11-02T00:00:00Z'))).toBe('1 día');
  });

  it('permisos como en la web', () => {
    const mine = report({ assignee: { id: 'op', name: 'O' } });
    expect(can.changeStatus(OPERATOR, mine)).toBe(true);
    expect(can.changeStatus(OPERATOR, report())).toBe(false);
    expect(can.changeStatus(ADMIN, report())).toBe(true);
    expect(can.manageCatalog(OPERATOR)).toBe(false);
    expect(isStaff(CITIZEN)).toBe(false);
  });

  it('arma la consulta sin vacíos', () => {
    expect(query({ q: 'a b', status: '', page: 1 })).toBe('?q=a%20b&page=1');
    expect(query({})).toBe('');
  });
});
