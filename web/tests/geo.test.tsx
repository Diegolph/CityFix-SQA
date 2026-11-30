import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MapKey } from '../src/components/map/MapKey';
import { MapOverlay } from '../src/components/map/MapOverlay';
import { categoryPath } from '../src/components/map/categoryIcons';
import { OUTSIDE, contains, inMunicipality, municipalityOf, openByMunicipality } from '../src/lib/geo';
import { can, statusBlocked } from '../src/lib/permissions';
import { ADMIN, CITIZEN, MUNICIPALITIES, OPERATOR, report } from './utils';

const [centro, norte] = MUNICIPALITIES.features as [(typeof MUNICIPALITIES.features)[number], (typeof MUNICIPALITIES.features)[number]];
const inCentro = report();
const inNorte = report({ id: 'n', latitude: 17.2, longitude: -96.72 });
const outside = report({ id: 'f', latitude: 18, longitude: -96.72 });
const noPoint = report({ id: 's', latitude: null, longitude: null });

describe('municipios', () => {
  it('ubica cada punto (GeoJSON va en [lng, lat])', () => {
    expect(contains(centro, 17.06, -96.72)).toBe(true);
    expect(contains(centro, -96.72, 17.06)).toBe(false);
    expect(municipalityOf(inNorte, MUNICIPALITIES.features)).toBe('Norte');
    expect(municipalityOf(noPoint, MUNICIPALITIES.features)).toBeUndefined();
  });

  it('respeta huecos y multipolígonos', () => {
    const outer = centro.geometry.coordinates[0]!;
    const hole = [[-96.73, 17.05], [-96.71, 17.05], [-96.71, 17.07], [-96.73, 17.07], [-96.73, 17.05]];
    const holed = { ...centro, geometry: { type: 'Polygon' as const, coordinates: [outer, hole] } };
    expect(contains(holed, 17.06, -96.72)).toBe(false);
    const multi = { ...centro, geometry: { type: 'MultiPolygon' as const, coordinates: [centro.geometry.coordinates, norte.geometry.coordinates] } };
    expect(contains(multi, 17.2, -96.72)).toBe(true);
  });

  it('filtra y cuenta lo que sigue sin resolver', () => {
    const all = [inCentro, inNorte, outside, noPoint, report({ id: 'r', status: 'RESOLVED' }), report({ id: 'a', status: 'ASSIGNED' })];
    expect(inMunicipality(all, MUNICIPALITIES.features, undefined)).toBe(all);
    expect(inMunicipality(all, MUNICIPALITIES.features, 'Norte')).toEqual([inNorte]);
    expect(inMunicipality(all, [], 'Norte')).toEqual([]);
    expect(openByMunicipality(all, MUNICIPALITIES.features)).toEqual([
      { name: 'Centro', count: 2 }, { name: OUTSIDE, count: 1 }, { name: 'Norte', count: 1 },
    ]);
  });
});

describe('leyenda y controles del mapa', () => {
  it('explica estados, categorías (símbolo o inicial), grupos y calor', async () => {
    render(<MapKey categories={['Bache', 'Parques', 'Bache']} />);
    const legend = screen.getByRole('group', { name: 'Leyenda del mapa' });
    // los colores se ven siempre; el detalle se despliega
    expect(legend).toHaveTextContent('Asignado');
    expect(legend).not.toHaveTextContent('agrupados');
    await userEvent.click(screen.getByRole('button', { name: 'Símbolos' }));
    for (const text of ['Abierto', 'Asignado', 'En proceso', 'Resuelto', 'Rechazado', 'Bache', 'Parques', 'agrupados', 'Mapa de calor']) {
      expect(legend).toHaveTextContent(text);
    }
    expect(categoryPath('Bache')).toBeDefined();
    expect(categoryPath('Parques')).toBeUndefined();
    await userEvent.click(screen.getByRole('button', { name: 'Símbolos' }));
    expect(legend).not.toHaveTextContent('agrupados');
  });

  it('el interruptor de límites avisa el cambio y muestra el fallo de carga', async () => {
    const onBoundaries = vi.fn();
    render(<MapOverlay boundaries failed onBoundaries={onBoundaries} />);
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los límites.');
    await userEvent.click(screen.getByLabelText('Límites municipales'));
    expect(onBoundaries).toHaveBeenCalledWith(false);
  });
});

describe('permisos', () => {
  it('solo el ciudadano reporta; "Asignado" exige responsable y "Abierto" no lo admite', () => {
    expect([CITIZEN, OPERATOR, ADMIN].map((u) => can.createReport(u))).toEqual([true, false, false]);
    expect(statusBlocked(report(), 'ASSIGNED')).toBe(true);
    expect(statusBlocked(report(), 'IN_PROGRESS')).toBe(false);
    const assigned = report({ status: 'ASSIGNED', assignee: { id: 'op', name: 'Op' } });
    expect(statusBlocked(assigned, 'OPEN')).toBe(true);
    expect(statusBlocked(assigned, 'ASSIGNED')).toBe(false);
  });
});
