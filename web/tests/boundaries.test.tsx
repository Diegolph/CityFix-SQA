import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useBoundaries } from '../src/hooks/useBoundaries';
import { MapPage } from '../src/pages/MapPage';
import { CitizenReportPage } from '../src/pages/citizen/CitizenReportPage';
import { CityMapPage } from '../src/pages/citizen/CityMapPage';
import { MyReportsPage } from '../src/pages/citizen/MyReportsPage';
import { CATEGORIES, CITIZEN, MUNICIPALITIES, OPERATOR, mockApi, ok, paged, renderPage, report } from './utils';

const north = report({ id: 'n', title: 'Fuga al norte', latitude: 17.2, longitude: -96.72 });
const routes = () => ({
  'GET /reports/map': ok([report(), north]),
  'GET /categories': ok(CATEGORIES),
  'GET /geo/municipalities': ok(MUNICIPALITIES),
});

function Toggle() {
  const [show, setShow] = useBoundaries();
  return <input type="checkbox" aria-label="límites" checked={show} onChange={(e) => setShow(e.target.checked)} />;
}

describe('límites recordados por usuario', () => {
  it('cada usuario conserva su preferencia', async () => {
    const first = renderPage(<Toggle />, { path: '/', as: CITIZEN });
    await userEvent.click(screen.getByLabelText('límites'));
    first.unmount();
    const again = renderPage(<Toggle />, { path: '/', as: CITIZEN });
    expect(screen.getByLabelText('límites')).toBeChecked();
    again.unmount();
    renderPage(<Toggle />, { path: '/', as: OPERATOR });
    expect(screen.getByLabelText('límites')).not.toBeChecked();
  });
});

describe('filtro por municipio', () => {
  it('mapa operativo: filtra desde el selector y desde el resumen', async () => {
    mockApi(routes());
    renderPage(<MapPage />, { path: '/mapa', as: OPERATOR });
    expect(await screen.findByText('Reportes (2)')).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: /^Norte/ }));
    expect(await screen.findByText('Reportes (1)')).toBeInTheDocument();
    expect(screen.getByLabelText('Municipio')).toHaveValue('Norte');
    await userEvent.selectOptions(screen.getByLabelText('Municipio'), '');
    expect(await screen.findByText('Reportes (2)')).toBeInTheDocument();
  });

  it('mapa de la ciudad: filtra por municipio', async () => {
    mockApi(routes());
    renderPage(<CityMapPage />, { path: '/mis-reportes/mapa', as: CITIZEN });
    await screen.findByRole('option', { name: 'Centro' });
    await userEvent.selectOptions(screen.getByLabelText('Municipio'), 'Centro');
    expect(await screen.findByText('Reportes (1)')).toBeInTheDocument();
  });

  it('avisa si no cargan los límites', async () => {
    mockApi({ 'GET /reports/map': ok([]), 'GET /categories': ok(CATEGORIES) });
    renderPage(<CityMapPage />, { path: '/mis-reportes/mapa', as: CITIZEN });
    expect(await screen.findByText('No se pudieron cargar los límites municipales.')).toBeInTheDocument();
  });
});

describe('permisos en las vistas ciudadanas', () => {
  it('al personal no se le ofrece crear reportes', async () => {
    mockApi({ ...routes(), 'GET /reports': ok(paged([])) });
    renderPage(<MyReportsPage />, { path: '/mis-reportes', as: OPERATOR });
    expect(await screen.findByText('Todavía no has hecho ningún reporte.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Nuevo reporte|Reporta un problema/ })).not.toBeInTheDocument();
  });

  it('un reporte ajeno no pide ni muestra el historial', async () => {
    const api = mockApi({
      'GET /reports/:id': ok(report({ author: { id: 'otro', name: 'Otro' } })),
      'GET /reports/:id/comments': ok(paged([])),
    });
    renderPage(<CitizenReportPage />, { path: '/mis-reportes/:id', url: '/mis-reportes/r1', as: CITIZEN });
    expect(await screen.findByText('Sin comentarios todavía.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Seguimiento' })).not.toBeInTheDocument();
    await waitFor(() => expect(api.find('GET', '/reports/r1')).toHaveLength(1));
    expect(api.find('GET', '/reports/r1/history')).toHaveLength(0);
  });
});
