import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildPopup } from '../../src/components/map/popup';
import { countByStatus, heatPoints, summarize, withinDays, type MappedReport } from '../../src/lib/mapData';
import { MapPage } from '../../src/pages/MapPage';
import { CityMapPage } from '../../src/pages/citizen/CityMapPage';
import { ADMIN, CATEGORIES, CITIZEN, OPERATOR, mockApi, ok, paged, renderPage, report } from '../utils';

const old = report({ id: 'r1', title: 'Bache viejo', createdAt: '2020-01-01T00:00:00.000Z' });
const fresh = report({
  id: 'r2', title: 'Luminaria nueva', status: 'RESOLVED', assignee: { id: 'op', name: 'Operador' },
  author: { id: 'otro', name: 'Otro' }, createdAt: new Date().toISOString(),
});

const routes = () => ({
  'GET /reports/map': ok([fresh, old]),
  'GET /categories': ok(CATEGORIES),
  'GET /users': (c: { query: URLSearchParams }) => ok(paged(c.query.get('role') === 'ADMIN' ? [ADMIN] : [OPERATOR])),
  'PATCH /reports/:id/status': ok({ ...old, status: 'IN_PROGRESS' }),
  'PATCH /reports/:id/assignee': ok(old),
});

describe('datos del mapa', () => {
  it('resume, cuenta, pondera el calor y filtra por periodo', () => {
    expect(summarize([old, fresh])).toMatchObject({ total: 2, open: 1, unassigned: 1, stale: 1 });
    expect(countByStatus([old, fresh])).toMatchObject({ PENDING: 1, RESOLVED: 1, REJECTED: 0 });
    expect(heatPoints([old, fresh, report({ latitude: null })]).map((p) => p[2])).toEqual([1, 0.3]);
    expect(withinDays([old, fresh], 7)).toEqual([fresh]);
    expect(withinDays([old, fresh], undefined)).toHaveLength(2);
  });

  it('el globo trata el texto del usuario como texto, no como HTML', () => {
    const onOpen = vi.fn();
    const evil = report({ title: '<img src=x onerror=alert(1)>', imageUrl: '/uploads/a.png' }) as MappedReport;
    const popup = buildPopup(evil, { staff: true, onOpen });
    expect(popup.querySelectorAll('img')).toHaveLength(1); // solo la foto del reporte
    expect(popup.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(popup.textContent).toContain('Responsable: Sin asignar');
    popup.querySelector('button')!.click();
    expect(onOpen).toHaveBeenCalled();
    expect(buildPopup(evil, { staff: false, onOpen }).textContent).not.toContain('Responsable');
  });
});

describe('MapPage', () => {
  it('muestra resumen, lista lo abierto primero y filtra por estado y periodo', async () => {
    mockApi(routes());
    renderPage(<MapPage />, { path: '/mapa' });
    expect(await screen.findByText('Reportes (2)')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Bache viejo');

    await userEvent.click(screen.getByRole('button', { name: /^Resuelto/ }));
    expect(await screen.findByText('Reportes (1)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Resuelto/ }));

    await userEvent.selectOptions(screen.getByLabelText('Periodo'), '7');
    expect(await screen.findByText('Reportes (1)')).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Mapa de calor'));
  });

  it('envía los filtros a la API', async () => {
    const api = mockApi(routes());
    renderPage(<MapPage />, { path: '/mapa' });
    await screen.findByText('Reportes (2)');
    await userEvent.selectOptions(screen.getByLabelText('Responsable'), 'none');
    await waitFor(() => expect(api.find('GET', '/reports/map').at(-1)!.query.get('assigneeId')).toBe('none'));
    await userEvent.type(screen.getByLabelText('Buscar en el mapa'), 'fuga');
    await waitFor(() => expect(api.find('GET', '/reports/map').at(-1)!.query.get('q')).toBe('fuga'));
  });

  it('el admin cambia estado y asigna desde el mapa', async () => {
    const api = mockApi(routes());
    renderPage(<MapPage />, { path: '/mapa' });
    await userEvent.click(await screen.findByRole('button', { name: /Bache viejo/ }));
    const panel = within(screen.getByRole('region', { name: 'Reporte seleccionado' }));
    await userEvent.selectOptions(panel.getByLabelText('Estado'), 'IN_PROGRESS');
    await waitFor(() => expect(api.find('PATCH', '/reports/r1/status')[0]!.body).toEqual({ status: 'IN_PROGRESS' }));
    await panel.findByRole('option', { name: 'Operador' });
    await userEvent.selectOptions(panel.getByLabelText('Asignar a'), 'op');
    await waitFor(() => expect(api.find('PATCH', '/reports/r1/assignee')[0]!.body).toEqual({ assigneeId: 'op' }));
  });

  it('el operador no puede asignar ni mover reportes ajenos', async () => {
    mockApi(routes());
    renderPage(<MapPage />, { path: '/mapa', as: OPERATOR });
    await userEvent.click(await screen.findByRole('button', { name: /Bache viejo/ }));
    const panel = within(screen.getByRole('region', { name: 'Reporte seleccionado' }));
    expect(panel.getByLabelText('Estado')).toBeDisabled();
    expect(panel.queryByLabelText('Asignar a')).not.toBeInTheDocument();
  });
});

describe('CityMapPage', () => {
  it('lista los reportes de la ciudad y permite ver solo los propios', async () => {
    const api = mockApi(routes());
    renderPage(<CityMapPage />, { path: '/mis-reportes/mapa', as: CITIZEN });
    expect(await screen.findByText('Reportes (2)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Bache viejo/ })).toHaveTextContent('tuyo');
    await userEvent.click(screen.getByRole('button', { name: /Bache viejo/ }));
    await userEvent.click(screen.getByLabelText('Solo mis reportes'));
    await waitFor(() => expect(api.find('GET', '/reports/map').at(-1)!.query.get('authorId')).toBe('ana'));
    await userEvent.click(screen.getByRole('button', { name: 'Reportar un problema' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/mis-reportes/nuevo');
  });
});
