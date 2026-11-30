import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { ReportDetailPage } from '../../src/pages/ReportDetailPage';
import { ReportsPage } from '../../src/pages/ReportsPage';
import { NotFoundPage } from '../../src/pages/NotFoundPage';
import { ADMIN, CATEGORIES, CITIZEN, OPERATOR, apiError, mockApi, ok, paged, renderPage, report } from '../utils';

const CAT_UUID = '11111111-1111-4111-8111-111111111111';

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

  it('sanitiza parámetros inválidos en la URL y limpia filtros activos', async () => {
    const api = mockApi(routes());
    renderPage(<ReportsPage />, {
      path: '/reports',
      url: '/reports?status=INVALID&sortBy=nope&order=sideways&page=-5&q=bache',
    });
    await screen.findByRole('link', { name: 'Luminaria' });

    const q0 = lastQuery(api);
    expect(q0.get('status')).toBeNull();
    expect(q0.get('sortBy')).toBe('createdAt');
    expect(q0.get('order')).toBe('desc');
    expect(q0.get('page')).toBe('1');
    expect(q0.get('q')).toBe('bache');
    expect(screen.getByLabelText('Buscar')).toHaveValue('bache');

    await userEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    await waitFor(() => expect(lastQuery(api).get('q')).toBeNull());
    expect(screen.getByLabelText('Buscar')).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();
  });
});

describe('ReportDetailPage', () => {
  const base = (r = report({ imageUrl: '/uploads/x.png', category: { id: CAT_UUID, name: 'Bache' } })) => ({
    'GET /reports/:id': ok(r),
    'GET /categories': ok([{ id: CAT_UUID, name: 'Bache' }]),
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
    expect(screen.queryByRole('button', { name: 'Editar reporte' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Eliminar comentario/ })).not.toBeInTheDocument();
  });

  it('el operador asignado puede cambiar el estado', async () => {
    mockApi(base(report({ assignee: { id: 'op', name: 'Operador' } })));
    renderPage(<ReportDetailPage />, { path: '/reports/:id', url: '/reports/r1', as: OPERATOR });
    expect(await screen.findByLabelText('Cambiar estado')).toBeEnabled();
  });

  it('admin edita los datos del reporte y abre/cierra el lightbox de la foto', async () => {
    let current = report({ imageUrl: '/uploads/x.png', category: { id: CAT_UUID, name: 'Bache' } });
    const api = mockApi({
      ...base(),
      'GET /reports/:id': () => ok(current),
      'PUT /reports/:id': (c) => {
        current = {
          ...current,
          ...(c.body as Record<string, unknown>),
        };
        return ok(current);
      },
    });
    renderPage(<ReportDetailPage />, { path: '/reports/:id', url: '/reports/r1' });
    await screen.findByRole('heading', { name: 'Bache en Av. Juárez' });

    // Lightbox: abrir, clicar contenido sin cerrar, Escape, volver a abrir y clic en backdrop / Cerrar
    await userEvent.click(screen.getByRole('button', { name: 'Ampliar foto' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const fullImg = within(dialog).getByRole('img');
    await userEvent.click(fullImg);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByAltText('Foto del reporte Bache en Av. Juárez'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Ampliar foto' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Admin edita el reporte
    await userEvent.click(screen.getByRole('button', { name: 'Editar reporte' }));
    await userEvent.clear(screen.getByLabelText(/^Título/));
    await userEvent.type(screen.getByLabelText(/^Título/), 'Bache reparado parcialmente');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(api.find('PUT', '/reports/r1')).toHaveLength(1));
    expect(await screen.findByRole('heading', { name: 'Bache reparado parcialmente' })).toBeInTheDocument();
  });

  it('muestra error si falla eliminar comentario y pagina comentarios', async () => {
    const api = mockApi({
      ...base(),
      'GET /reports/:id/comments': (c) => {
        const p = Number(c.query.get('page') ?? 1);
        return ok({
          data: [{ id: `k${p}`, content: `Comentario ${p}`, reportId: 'r1', author: { id: 'ana', name: 'Ana' }, createdAt: '2026-11-20T10:00:00.000Z' }],
          meta: { page: p, limit: 50, total: 55, totalPages: 2 },
        });
      },
      'DELETE /comments/:id': apiError(500, 'ERROR', 'Error al eliminar comentario'),
    });
    renderPage(<ReportDetailPage />, { path: '/reports/:id', url: '/reports/r1' });
    expect(await screen.findByText('Comentario 1')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(await screen.findByText('Comentario 2')).toBeInTheDocument();
    expect(api.find('GET', '/reports/r1/comments').at(-1)!.query.get('page')).toBe('2');

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar comentario de Ana' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Error al eliminar comentario');
  });

  it('404 muestra mensaje', async () => {
    mockApi({});
    renderPage(<ReportDetailPage />, { path: '/reports/:id', url: '/reports/nope' });
    expect(await screen.findByText(/No se encontró el reporte/)).toBeInTheDocument();
  });
});

describe('NotFoundPage', () => {
  it('enlaza según el rol o sesión', () => {
    const { unmount } = renderPage(<NotFoundPage />, { path: '/no-existe' });
    expect(screen.getByRole('link', { name: 'Ir al dashboard' })).toHaveAttribute('href', '/');
    unmount();

    const { unmount: unmountCitizen } = renderPage(<NotFoundPage />, { path: '/no-existe', as: CITIZEN });
    expect(screen.getByRole('link', { name: 'Ir a mis reportes' })).toHaveAttribute('href', '/mis-reportes');
    unmountCitizen();

    renderPage(<NotFoundPage />, { path: '/no-existe', as: null });
    expect(screen.getByRole('link', { name: 'Ir a iniciar sesión' })).toHaveAttribute('href', '/login');
  });
});
