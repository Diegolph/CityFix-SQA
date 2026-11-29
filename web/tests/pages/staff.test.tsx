import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { ReportDetailPage } from '../../src/pages/ReportDetailPage';
import { ReportsPage } from '../../src/pages/ReportsPage';
import { NotFoundPage } from '../../src/pages/NotFoundPage';
import { ADMIN, CATEGORIES, OPERATOR, apiError, mockApi, ok, paged, renderPage, report } from '../utils';

beforeEach(() => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

describe('DashboardPage', () => {
  it('muestra conteos, categorías y listas', async () => {
    mockApi({
      'GET /stats/reports-by-status': ok({ total: 9, unassigned: 4, byStatus: { PENDING: 5, IN_PROGRESS: 2, RESOLVED: 1, REJECTED: 1 } }),
      'GET /stats/reports-by-category': ok([{ id: 'c1', name: 'Bache', count: 6 }, { id: 'c2', name: 'Alumbrado', count: 0 }]),
      'GET /reports': (c) => ok(paged(c.query.get('assigneeId') ? [] : [report()])),
    });
    renderPage(<DashboardPage />, { path: '/', as: OPERATOR });
    expect(await screen.findByText('9')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sin asignar\s*4/ })).toHaveAttribute('href', '/reports?assigneeId=none');
    expect(screen.getByRole('link', { name: /Pendiente\s*5/ })).toHaveAttribute('href', '/reports?status=PENDING');
    expect(screen.getByRole('link', { name: 'Bache' })).toHaveAttribute('href', '/reports?categoryId=c1');
    expect(await screen.findByText('No tienes reportes asignados.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bache en Av. Juárez' })).toHaveAttribute('href', '/reports/r1');
  });

  it('avisa si fallan las estadísticas', async () => {
    mockApi({ 'GET /reports': ok(paged([])) });
    renderPage(<DashboardPage />, { path: '/' });
    expect(await screen.findByText('No se pudieron cargar las estadísticas.')).toBeInTheDocument();
  });
});

describe('ReportsPage', () => {
  const routes = (total = 2) => ({
    'GET /reports': ok(paged([report(), report({ id: 'r2', title: 'Luminaria', assignee: { id: 'op', name: 'Operador' }, status: 'RESOLVED' as const })], total)),
    'GET /categories': ok(CATEGORIES),
    'GET /users': (c: { query: URLSearchParams }) => ok(paged(c.query.get('role') === 'ADMIN' ? [ADMIN] : [OPERATOR])),
  });
  const lastQuery = (api: ReturnType<typeof mockApi>) => api.find('GET', '/reports').at(-1)!.query;

  it('lista reportes con responsable', async () => {
    mockApi(routes());
    renderPage(<ReportsPage />, { path: '/reports' });
    expect(await screen.findByRole('link', { name: 'Luminaria' })).toBeInTheDocument();
    const rows = screen.getAllByRole('row');
    expect(within(rows[1]!).getByText('Sin asignar')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('Operador')).toBeInTheDocument();
    expect(screen.getByText('2 resultados')).toBeInTheDocument();
  });

  it('cada filtro cambia la consulta y vuelve a la página 1', async () => {
    const api = mockApi(routes(45));
    renderPage(<ReportsPage />, { path: '/reports' });
    await screen.findByRole('link', { name: 'Luminaria' });

    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await waitFor(() => expect(lastQuery(api).get('page')).toBe('2'));

    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'RESOLVED');
    await waitFor(() => expect(lastQuery(api).get('status')).toBe('RESOLVED'));
    expect(lastQuery(api).get('page')).toBe('1');

    await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'c2');
    await waitFor(() => expect(lastQuery(api).get('categoryId')).toBe('c2'));

    await screen.findByRole('option', { name: 'Operador' });
    await userEvent.selectOptions(screen.getByLabelText('Responsable'), 'none');
    await waitFor(() => expect(lastQuery(api).get('assigneeId')).toBe('none'));

    await userEvent.selectOptions(screen.getByLabelText('Ordenar por'), 'status');
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar orden' }));
    await waitFor(() => expect(lastQuery(api).get('order')).toBe('asc'));
    expect(lastQuery(api).get('sortBy')).toBe('status');

    await userEvent.type(screen.getByLabelText('Buscar'), 'bache');
    await waitFor(() => expect(lastQuery(api).get('q')).toBe('bache'));
  });

  it('estado vacío y error', async () => {
    mockApi({ 'GET /reports': ok(paged([])), 'GET /categories': ok([]) });
    renderPage(<ReportsPage />, { path: '/reports', as: OPERATOR });
    expect(await screen.findByText('Sin resultados con estos filtros.')).toBeInTheDocument();
  });

  it('muestra error si la API falla', async () => {
    mockApi({ 'GET /reports': apiError(500, 'ERROR'), 'GET /categories': ok([]) });
    renderPage(<ReportsPage />, { path: '/reports', as: OPERATOR });
    expect(await screen.findByText('No se pudieron cargar los reportes.')).toBeInTheDocument();
  });
});

describe('ReportDetailPage', () => {
  const base = (r = report({ imageUrl: '/uploads/x.png' })) => ({
    'GET /reports/:id': ok(r),
    'GET /reports/:id/history': ok([{ id: 'h1', from: null, to: 'PENDING', changedBy: { id: 'ana', name: 'Ana' }, createdAt: r.createdAt }]),
    'GET /reports/:id/assignments': ok([]),
    'GET /reports/:id/comments': ok(paged([{ id: 'k1', content: 'Sigue igual', reportId: r.id, author: { id: 'ana', name: 'Ana' }, createdAt: r.createdAt }])),
    'GET /users': (c: { query: URLSearchParams }) => ok(paged(c.query.get('role') === 'ADMIN' ? [ADMIN] : [OPERATOR])),
  });

  it('el admin asigna, cambia estado, comenta y elimina', async () => {
    const api = mockApi({
      ...base(),
      'PATCH /reports/:id/assignee': ok(report({ assignee: { id: 'op', name: 'Operador' } })),
      'PATCH /reports/:id/status': ok(report({ status: 'IN_PROGRESS' })),
      'POST /reports/:id/comments': { status: 201, body: {} },
      'DELETE /comments/:id': { status: 204 },
      'DELETE /reports/:id': { status: 204 },
    });
    renderPage(<ReportDetailPage />, { path: '/reports/:id', url: '/reports/r1' });

    expect(await screen.findByRole('heading', { name: 'Bache en Av. Juárez' })).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAttribute('src', '/uploads/x.png');
    expect(screen.getByRole('link', { name: 'Ver en mapa' }).getAttribute('href')).toContain('mlat=17.066');
    expect(screen.getByText('Creado como Pendiente')).toBeInTheDocument();

    await screen.findByRole('option', { name: 'Operador (Operador)' });
    await userEvent.selectOptions(screen.getByLabelText('Responsable'), 'op');
    await waitFor(() => expect(api.find('PATCH', '/reports/r1/assignee')[0]?.body).toEqual({ assigneeId: 'op' }));

    await userEvent.selectOptions(screen.getByLabelText('Cambiar estado'), 'IN_PROGRESS');
    await waitFor(() => expect(api.find('PATCH', '/reports/r1/status')[0]?.body).toEqual({ status: 'IN_PROGRESS' }));

    await userEvent.type(screen.getByLabelText('Nuevo comentario'), 'Vamos para allá');
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }));
    await waitFor(() => expect(api.find('POST', '/reports/r1/comments')[0]?.body).toEqual({ content: 'Vamos para allá' }));

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar comentario de Ana' }));
    await waitFor(() => expect(api.find('DELETE', '/comments/k1')).toHaveLength(1));

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar reporte' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/reports');
  });

  it('muestra el error si cambiar estado falla', async () => {
    mockApi({ ...base(), 'PATCH /reports/:id/status': apiError(400, 'BAD_REQUEST', 'El reporte ya tiene ese estado') });
    renderPage(<ReportDetailPage />, { path: '/reports/:id', url: '/reports/r1' });
    await userEvent.selectOptions(await screen.findByLabelText('Cambiar estado'), 'RESOLVED');
    expect(await screen.findByText('El reporte ya tiene ese estado')).toBeInTheDocument();
  });

  it('un operador sin el reporte asignado solo puede verlo', async () => {
    mockApi(base(report({ assignee: { id: 'otro', name: 'Otro' } })));
    renderPage(<ReportDetailPage />, { path: '/reports/:id', url: '/reports/r1', as: OPERATOR });
    expect(await screen.findByLabelText('Cambiar estado')).toBeDisabled();
    expect(screen.getByText('Solo puedes cambiar el estado de reportes asignados a ti.')).toBeInTheDocument();
    expect(screen.getByText('Otro')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar reporte' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Eliminar comentario/ })).not.toBeInTheDocument();
  });

  it('el operador asignado puede cambiar el estado', async () => {
    mockApi(base(report({ assignee: { id: 'op', name: 'Operador' } })));
    renderPage(<ReportDetailPage />, { path: '/reports/:id', url: '/reports/r1', as: OPERATOR });
    expect(await screen.findByLabelText('Cambiar estado')).toBeEnabled();
  });

  it('404 muestra mensaje', async () => {
    mockApi({});
    renderPage(<ReportDetailPage />, { path: '/reports/:id', url: '/reports/nope' });
    expect(await screen.findByText(/No se encontró el reporte/)).toBeInTheDocument();
  });
});

describe('NotFoundPage', () => {
  it('enlaza al dashboard', () => {
    renderPage(<NotFoundPage />, { path: '/no-existe' });
    expect(screen.getByRole('link', { name: 'Ir al dashboard' })).toHaveAttribute('href', '/');
  });
});
