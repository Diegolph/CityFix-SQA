import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CitizenReportPage } from '../../src/pages/citizen/CitizenReportPage';
import { MyReportsPage } from '../../src/pages/citizen/MyReportsPage';
import { NewReportPage, validateImage } from '../../src/pages/citizen/NewReportPage';
import { CITIZEN, apiError, mockApi, ok, paged, renderPage, report } from '../utils';

// El schema compartido exige UUID en categoryId.
const CAT_ID = '11111111-1111-4111-8111-111111111111';
const CATEGORIES = [{ id: CAT_ID, name: 'Bache' }];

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
});

describe('CitizenReportPage', () => {
  const routes = (r = report({ assignee: { id: 'op', name: 'Operador' } })) => ({
    'GET /reports/:id': ok(r),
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

    await userEvent.type(screen.getByLabelText('Nuevo comentario'), '¿Para cuándo?');
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }));
    await waitFor(() => expect(api.find('POST', '/reports/r1/comments')[0]?.body).toEqual({ content: '¿Para cuándo?' }));

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar reporte' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/mis-reportes');
  });

  it('un reporte ajeno no se puede eliminar; 404 muestra mensaje', async () => {
    mockApi(routes(report({ author: { id: 'otro', name: 'Otro' } })));
    renderPage(<CitizenReportPage />, { path: '/mis-reportes/:id', url: '/mis-reportes/r1', as: CITIZEN });
    expect(await screen.findByText('Aún no tiene responsable asignado.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar reporte' })).not.toBeInTheDocument();
  });

  it('404', async () => {
    mockApi({});
    renderPage(<CitizenReportPage />, { path: '/mis-reportes/:id', url: '/mis-reportes/zz', as: CITIZEN });
    expect(await screen.findByText(/No se encontró el reporte/)).toBeInTheDocument();
  });
});
