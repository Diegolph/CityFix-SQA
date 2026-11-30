import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CitizenReportPage } from '../../src/pages/citizen/CitizenReportPage';
import { MyReportsPage } from '../../src/pages/citizen/MyReportsPage';
import { NewReportPage, validateImage } from '../../src/pages/citizen/NewReportPage';
import { CITIZEN, apiError, mockApi, ok, paged, renderPage, report } from '../utils';

// El schema compartido exige UUID en categoryId.
const CAT_ID = '11111111-1111-4111-8111-111111111111';
const CAT_2_ID = '22222222-2222-4222-8222-222222222222';
const CATEGORIES = [
  { id: CAT_ID, name: 'Bache' },
  { id: CAT_2_ID, name: 'Alumbrado' },
];

beforeEach(() => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
});

describe('MyReportsPage', () => {
  it('lista solo los reportes del ciudadano', async () => {
    const api = mockApi({ 'GET /reports': ok(paged([report({ commentsCount: 1 })])) });
    renderPage(<MyReportsPage />, { path: '/mis-reportes', as: CITIZEN });
    expect(await screen.findByRole('link', { name: 'Bache en Av. Juárez' })).toHaveAttribute('href', '/mis-reportes/r1');
    expect(screen.getByText(/1 comentario$/)).toBeInTheDocument();
    expect(api.find('GET', '/reports')[0]!.query.get('authorId')).toBe('ana');
  });

  it('estado vacío invita a reportar', async () => {
    mockApi({ 'GET /reports': ok(paged([])) });
    renderPage(<MyReportsPage />, { path: '/mis-reportes', as: CITIZEN });
    expect(await screen.findByText('Todavía no has hecho ningún reporte.')).toBeInTheDocument();
  });

  it('filtra por estado y búsqueda, muestra vacío filtrado y limpia filtros', async () => {
    const api = mockApi({
      'GET /reports': (c) => {
        const hasFilter = c.query.get('status') || c.query.get('q');
        return ok(hasFilter ? paged([]) : paged([report()]));
      },
    });
    renderPage(<MyReportsPage />, { path: '/mis-reportes', as: CITIZEN });
    await screen.findByRole('link', { name: 'Bache en Av. Juárez' });

    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'RESOLVED');
    await waitFor(() => expect(api.find('GET', '/reports').at(-1)!.query.get('status')).toBe('RESOLVED'));
    expect(await screen.findByText('Sin resultados con estos filtros.')).toBeInTheDocument();
    expect(screen.queryByText('Todavía no has hecho ningún reporte.')).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Buscar en mis reportes'), 'fuga');
    await waitFor(() => expect(api.find('GET', '/reports').at(-1)!.query.get('q')).toBe('fuga'));

    await userEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    await waitFor(() => expect(screen.getByLabelText('Buscar en mis reportes')).toHaveValue(''));
    expect(screen.getByLabelText('Estado')).toHaveValue('');
    expect(await screen.findByRole('link', { name: 'Bache en Av. Juárez' })).toBeInTheDocument();
  });
});

describe('NewReportPage', () => {
  const fill = async () => {
    await userEvent.type(screen.getByLabelText(/^Título/), 'Fuga de agua');
    await screen.findByRole('option', { name: 'Bache' }); // esperar a que carguen las categorías
    await userEvent.selectOptions(screen.getByLabelText(/^Categoría/), CAT_ID);
    await userEvent.type(screen.getByLabelText(/^Descripción/), 'Sale agua desde ayer en la banqueta');
  };

  it('valida los campos obligatorios y la ubicación incompleta', async () => {
    const api = mockApi({ 'GET /categories': ok(CATEGORIES) });
    renderPage(<NewReportPage />, { path: '/mis-reportes/nuevo', as: CITIZEN });
    await userEvent.type(screen.getByLabelText(/^Latitud/), '17.06');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));
    expect(screen.getByText('El título debe tener entre 3 y 120 caracteres.')).toBeInTheDocument();
    expect(screen.getByText('Elige una categoría.')).toBeInTheDocument();
    expect(screen.getByText('Describe el problema con 10 a 2000 caracteres.')).toBeInTheDocument();
    expect(screen.getByText('Escribe latitud y longitud, o deja ambas vacías.')).toBeInTheDocument();
    expect(api.find('POST', '/reports')).toHaveLength(0);
  });

  it('envía multipart con foto y ubicación y abre el reporte', async () => {
    const api = mockApi({ 'GET /categories': ok(CATEGORIES), 'POST /reports': { status: 201, body: report({ id: 'r9' }) } });
    renderPage(<NewReportPage />, { path: '/mis-reportes/nuevo', as: CITIZEN });
    await fill();
    await userEvent.type(screen.getByLabelText(/^Latitud/), '17.0607');
    await userEvent.type(screen.getByLabelText(/^Longitud/), '-96.7253');
    expect(screen.getByRole('link', { name: 'Ver en mapa' })).toBeInTheDocument();
    const photo = new File(['png'], 'foto.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText(/^Foto/), photo);
    expect(screen.getByAltText('Vista previa de la foto')).toHaveAttribute('src', 'blob:preview');

    await userEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/mis-reportes/r9');
    const body = api.find('POST', '/reports')[0]!.body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect(Object.fromEntries([...body.entries()].filter(([k]) => k !== 'image'))).toEqual({
      title: 'Fuga de agua', description: 'Sale agua desde ayer en la banqueta', categoryId: CAT_ID, latitude: '17.0607', longitude: '-96.7253',
    });
    expect((body.get('image') as File).name).toBe('foto.png');
  });

  it('usa la ubicación del navegador o avisa si falla', async () => {
    mockApi({ 'GET /categories': ok(CATEGORIES) });
    const getCurrentPosition = vi.fn((ok: PositionCallback) => ok({ coords: { latitude: 17.06071234, longitude: -96.72531234 } } as GeolocationPosition));
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
    renderPage(<NewReportPage />, { path: '/mis-reportes/nuevo', as: CITIZEN });
    await userEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación' }));
    expect(screen.getByLabelText(/^Latitud/)).toHaveValue('17.060712');
    expect(screen.getByLabelText(/^Longitud/)).toHaveValue('-96.725312');

    getCurrentPosition.mockImplementation((_ok: PositionCallback, fail?: PositionErrorCallback | null) => fail?.({} as GeolocationPositionError));
    await userEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación' }));
    expect(screen.getByText('No se pudo obtener tu ubicación. Puedes escribirla a mano.')).toBeInTheDocument();
  });

  it('rechaza fotos inválidas y muestra errores del servidor', async () => {
    mockApi({ 'GET /categories': ok(CATEGORIES), 'POST /reports': apiError(400, 'UPLOAD_ERROR', 'La imagen excede 5 MB') });
    renderPage(<NewReportPage />, { path: '/mis-reportes/nuevo', as: CITIZEN });
    await fill();
    await userEvent.upload(screen.getByLabelText(/^Foto/), new File(['x'], 'doc.gif', { type: 'image/gif' }), { applyAccept: false });
    await userEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));
    expect(screen.getByText('La foto debe ser JPG, PNG o WebP.')).toBeInTheDocument();

    await userEvent.upload(screen.getByLabelText(/^Foto/), new File(['x'], 'ok.jpg', { type: 'image/jpeg' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Foto: La imagen excede 5 MB');
  });

  it('validateImage revisa tipo y tamaño', () => {
    expect(validateImage(null)).toBeNull();
    const big = new File(['x'], 'big.png', { type: 'image/png' });
    Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 });
    expect(validateImage(big)).toBe('La foto no puede pesar más de 5 MB.');
  });

  it('permite quitar la foto seleccionada y muestra contadores de caracteres', async () => {
    const api = mockApi({ 'GET /categories': ok(CATEGORIES), 'POST /reports': { status: 201, body: report({ id: 'r10' }) } });
    renderPage(<NewReportPage />, { path: '/mis-reportes/nuevo', as: CITIZEN });
    expect(screen.getByText('0/120')).toBeInTheDocument();
    expect(screen.getByText('0/2000')).toBeInTheDocument();

    await fill();
    expect(screen.getByText('12/120')).toBeInTheDocument();
    expect(screen.getByText('35/2000')).toBeInTheDocument();

    const invalid = new File(['x'], 'bad.gif', { type: 'image/gif' });
    await userEvent.upload(screen.getByLabelText(/^Foto/), invalid, { applyAccept: false });
    await userEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));
    expect(screen.getByText('La foto debe ser JPG, PNG o WebP.')).toBeInTheDocument();
    expect(screen.getByAltText('Vista previa de la foto')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Quitar foto' }));
    expect(screen.queryByAltText('Vista previa de la foto')).not.toBeInTheDocument();
    expect(screen.queryByText('La foto debe ser JPG, PNG o WebP.')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/mis-reportes/r10');
    const body = api.find('POST', '/reports')[0]!.body as FormData;
    expect(body.get('image')).toBeNull();
  });
});

describe('CitizenReportPage', () => {
  const routes = (r = report({ category: { id: CAT_ID, name: 'Bache' }, assignee: { id: 'op', name: 'Operador' } })) => ({
    'GET /reports/:id': ok(r),
    'GET /categories': ok(CATEGORIES),
    'GET /reports/:id/history': ok([
      { id: 'h1', from: null, to: 'PENDING', changedBy: { id: 'ana', name: 'Ana' }, createdAt: '2026-11-20T10:00:00.000Z' },
      { id: 'h2', from: 'PENDING', to: 'IN_PROGRESS', changedBy: { id: 'op', name: 'Operador' }, createdAt: '2026-11-21T10:00:00.000Z' },
    ]),
    'GET /reports/:id/comments': ok(paged([])),
    'POST /reports/:id/comments': { status: 201, body: {} },
    'DELETE /reports/:id': { status: 204 },
  });

  it('muestra seguimiento, comenta y elimina su reporte', async () => {
    const api = mockApi(routes());
    renderPage(<CitizenReportPage />, { path: '/mis-reportes/:id', url: '/mis-reportes/r1', as: CITIZEN });
    expect(await screen.findByText('Lo atiende: Operador')).toBeInTheDocument();
    expect(screen.getByText('Pendiente → En proceso')).toBeInTheDocument();
    expect(screen.getByText('Sin comentarios todavía.')).toBeInTheDocument();
    expect(screen.getByText('0/1000')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Nuevo comentario'), '¿Para cuándo?');
    expect(screen.getByText('13/1000')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }));
    await waitFor(() => expect(api.find('POST', '/reports/r1/comments')[0]?.body).toEqual({ content: '¿Para cuándo?' }));

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar reporte' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/mis-reportes');
  });

  it('permite editar un reporte PENDING, limpiar ubicación y cancelar/validar', async () => {
    let current = report({ category: { id: CAT_ID, name: 'Bache' }, assignee: { id: 'op', name: 'Operador' } });
    const api = mockApi({
      ...routes(),
      'GET /reports/:id': () => ok(current),
      'PUT /reports/:id': (c) => {
        current = {
          ...current,
          ...(c.body as Record<string, unknown>),
          category: { id: CAT_2_ID, name: 'Alumbrado' },
        };
        return ok(current);
      },
    });
    renderPage(<CitizenReportPage />, { path: '/mis-reportes/:id', url: '/mis-reportes/r1', as: CITIZEN });
    await screen.findByRole('heading', { name: 'Bache en Av. Juárez' });

    await userEvent.click(screen.getByRole('button', { name: 'Editar reporte' }));
    expect(screen.getByLabelText(/^Título/)).toHaveValue('Bache en Av. Juárez');

    // Cancelar cierra sin guardar
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();

    // Validación: título corto y coordenada incompleta
    await userEvent.click(screen.getByRole('button', { name: 'Editar reporte' }));
    await userEvent.clear(screen.getByLabelText(/^Título/));
    await userEvent.type(screen.getByLabelText(/^Título/), 'ab');
    await userEvent.clear(screen.getByLabelText(/^Longitud/));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(screen.getByText('El título debe tener entre 3 y 120 caracteres.')).toBeInTheDocument();
    expect(screen.getByText('Escribe latitud y longitud, o deja ambas vacías.')).toBeInTheDocument();
    expect(api.find('PUT', '/reports/r1')).toHaveLength(0);

    // Corregir campos y limpiar ambas coordenadas -> null
    await userEvent.clear(screen.getByLabelText(/^Título/));
    await userEvent.type(screen.getByLabelText(/^Título/), 'Luminaria apagada');
    await userEvent.selectOptions(screen.getByLabelText(/^Categoría/), CAT_2_ID);
    await userEvent.clear(screen.getByLabelText(/^Latitud/));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() =>
      expect(api.find('PUT', '/reports/r1')[0]?.body).toEqual({
        title: 'Luminaria apagada',
        description: 'Bache profundo frente al parque',
        categoryId: CAT_2_ID,
        latitude: null,
        longitude: null,
      }),
    );
    expect(await screen.findByRole('heading', { name: 'Luminaria apagada' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
  });

  it('muestra error del servidor al editar y oculta editar si no está PENDING', async () => {
    mockApi({
      ...routes(),
      'PUT /reports/:id': apiError(403, 'FORBIDDEN', 'Solo puedes editar reportes pendientes'),
    });
    const { unmount } = renderPage(<CitizenReportPage />, { path: '/mis-reportes/:id', url: '/mis-reportes/r1', as: CITIZEN });
    await userEvent.click(await screen.findByRole('button', { name: 'Editar reporte' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Solo puedes editar reportes pendientes');
    unmount();

    mockApi(routes(report({ status: 'IN_PROGRESS' })));
    renderPage(<CitizenReportPage />, { path: '/mis-reportes/:id', url: '/mis-reportes/r1', as: CITIZEN });
    await screen.findByRole('heading', { name: 'Bache en Av. Juárez' });
    expect(screen.queryByRole('button', { name: 'Editar reporte' })).not.toBeInTheDocument();
  });

  it('ciudadano elimina solo su comentario, pagina comentarios y ve error si falla borrar', async () => {
    let failDelete = false;
    const api = mockApi({
      ...routes(),
      'GET /reports/:id/comments': (c) => {
        const p = Number(c.query.get('page') ?? 1);
        const data = p === 1
          ? [
              { id: 'k1', content: 'Mi comentario', reportId: 'r1', author: { id: 'ana', name: 'Ana' }, createdAt: '2026-11-20T10:00:00.000Z' },
              { id: 'k2', content: 'Respuesta oficial', reportId: 'r1', author: { id: 'admin', name: 'Admin' }, createdAt: '2026-11-20T11:00:00.000Z' },
            ]
          : [{ id: 'k3', content: 'Página dos', reportId: 'r1', author: { id: 'ana', name: 'Ana' }, createdAt: '2026-11-21T10:00:00.000Z' }];
        return ok({ data, meta: { page: p, limit: 50, total: 51, totalPages: 2 } });
      },
      'DELETE /comments/:id': () => (failDelete ? apiError(500, 'ERROR', 'No se pudo eliminar') : { status: 204 }),
    });

    renderPage(<CitizenReportPage />, { path: '/mis-reportes/:id', url: '/mis-reportes/r1', as: CITIZEN });
    expect(await screen.findByText('Mi comentario')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eliminar comentario de Ana' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar comentario de Admin' })).not.toBeInTheDocument();

    // Paginación de comentarios
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(await screen.findByText('Página dos')).toBeInTheDocument();
    expect(api.find('GET', '/reports/r1/comments').at(-1)!.query.get('page')).toBe('2');

    // Borrar con error y luego exitoso
    failDelete = true;
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar comentario de Ana' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo eliminar');

    failDelete = false;
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar comentario de Ana' }));
    await waitFor(() => expect(api.find('DELETE', '/comments/k3')).toHaveLength(2));
  });

  it('un reporte ajeno no se puede eliminar; 404 muestra mensaje', async () => {
    mockApi(routes(report({ author: { id: 'otro', name: 'Otro' } })));
    renderPage(<CitizenReportPage />, { path: '/mis-reportes/:id', url: '/mis-reportes/r1', as: CITIZEN });
    expect(await screen.findByText('Aún no tiene responsable asignado.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar reporte' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar reporte' })).not.toBeInTheDocument();
  });

  it('404', async () => {
    mockApi({});
    renderPage(<CitizenReportPage />, { path: '/mis-reportes/:id', url: '/mis-reportes/zz', as: CITIZEN });
    expect(await screen.findByText(/No se encontró el reporte/)).toBeInTheDocument();
  });
});
