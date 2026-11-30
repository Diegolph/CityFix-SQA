import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Alert } from 'react-native';
import { queue } from '../src/offline';
import {
  ADMIN, baseRoutes, CATEGORIES, CITIZEN, fail, mockApi, ok, OPERATOR, paged, press, pressLabel, renderApp, report,
  resetDevice,
} from './utils';

beforeEach(resetDevice);

const animateToRegion = jest.requireMock<{ __animateToRegion: jest.Mock }>('react-native-maps').__animateToRegion;

const type = async (placeholder: string, value: string) =>
  fireEvent.changeText(await screen.findByPlaceholderText(placeholder), value);

/** Acepta el último botón del diálogo de confirmación. */
const confirmAlerts = () =>
  jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => { buttons?.[buttons.length - 1].onPress?.(); });

describe('sesión', () => {
  it('valida, muestra el error del servidor y entra como ciudadano', async () => {
    let attempts = 0;
    const api = mockApi({
      ...baseRoutes(CITIZEN),
      'POST /auth/login': () => (attempts++ === 0
        ? fail(401, 'Credenciales inválidas')
        : ok({ user: CITIZEN, accessToken: 'a', refreshToken: 'r' })),
      'POST /auth/logout': { status: 204 },
    });
    await renderApp();
    await press('Ingresar');
    expect(await screen.findByText('Ingresa correo y contraseña.')).toBeTruthy();
    await type('Correo electrónico', 'ana@t.local');
    await type('Contraseña', 'Password123');
    await press('Ingresar');
    expect(await screen.findByText('Credenciales inválidas')).toBeTruthy();
    await press('Ingresar');
    expect(await screen.findByText('Reportar un problema')).toBeTruthy();

    await press('Cuenta');
    await press('Cerrar sesión');
    expect(await screen.findByText('Ingresar')).toBeTruthy();
    await waitFor(() => expect(api.find('POST', '/auth/logout')).toHaveLength(1));
  });

  it('registra con las validaciones de la app', async () => {
    const api = mockApi({ ...baseRoutes(CITIZEN), 'POST /auth/register': ok({ user: CITIZEN, accessToken: 'a', refreshToken: 'r' }) });
    await renderApp();
    await press('¿No tienes cuenta? Regístrate');
    await press('Registrarse');
    expect(await screen.findByText('Por favor llena todos los campos.')).toBeTruthy();
    await type('Nombre completo', 'Ana 2');
    await type('Correo electrónico (@gmail.com)', 'ana@otro.com');
    await type('Contraseña (mínimo 8)', 'corta');
    await press('Registrarse');
    expect(await screen.findByText(/no debe contener números/)).toBeTruthy();
    await type('Nombre completo', 'Ana');
    await press('Registrarse');
    expect(await screen.findByText(/@gmail.com$/)).toBeTruthy();
    await type('Correo electrónico (@gmail.com)', 'ana@gmail.com');
    await press('Registrarse');
    expect(await screen.findByText(/al menos 8/)).toBeTruthy();
    await type('Contraseña (mínimo 8)', 'Password123');
    await press('Registrarse');
    expect(await screen.findByText('Reportar un problema')).toBeTruthy();
    expect(api.find('POST', '/auth/register')[0].body).toMatchObject({ email: 'ana@gmail.com' });
  });

  it('vuelve al login cuando el servidor da la sesión por vencida', async () => {
    mockApi({ 'POST /auth/refresh': fail(401, 'x'), 'GET /auth/me': fail(401, 'x'), 'GET /reports': fail(401, 'x') });
    await renderApp(CITIZEN);
    expect(await screen.findByText('Ingresar')).toBeTruthy();
  });
});

describe('ciudadanía', () => {
  it('ve sus reportes, pagina y no tiene panel', async () => {
    const api = mockApi({
      ...baseRoutes(CITIZEN),
      'GET /reports': (c) => ok(c.query.includes('page=2')
        ? paged([report({ id: 'r2', title: 'Segundo' })], 2, 2)
        : paged([report()], 2, 1)),
    });
    await renderApp(CITIZEN);
    expect(await screen.findByText('Bache en Juárez')).toBeTruthy();
    expect(screen.queryByText('Panel')).toBeNull();
    expect(api.find('GET', '/reports')[0].query).toContain('authorId=ana');
    await fireEvent(screen.getByText('Bache en Juárez'), 'onEndReached');
    expect(await screen.findByText('Segundo')).toBeTruthy();
  });

  it('crea un reporte con foto y ubicación', async () => {
    const api = mockApi({ ...baseRoutes(CITIZEN, []), 'POST /reports': { status: 201, body: report() } });
    jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValue({ granted: false } as never);
    jest.mocked(ImagePicker.requestMediaLibraryPermissionsAsync).mockResolvedValue({ granted: true } as never);
    jest.mocked(ImagePicker.launchImageLibraryAsync)
      .mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///big.jpg', fileSize: 9e6 }] } as never)
      .mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///a.jpg', mimeType: 'image/jpeg', fileSize: 10 }] } as never);
    jest.mocked(Location.requestForegroundPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as never).mockResolvedValue({ granted: true } as never);
    jest.mocked(Location.getCurrentPositionAsync).mockResolvedValue({ coords: { latitude: 17.06, longitude: -96.72 } } as never);

    await renderApp(CITIZEN);
    await press('Reportar un problema');
    await press('Enviar reporte');
    expect(await screen.findByText(/título necesita/)).toBeTruthy();
    await type('Título (p. ej. Bache en la esquina)', 'Fuga de agua');
    await press('Enviar reporte');
    expect(await screen.findByText(/descripción necesita/)).toBeTruthy();
    await type('Describe el problema', 'Sale agua desde ayer');
    await press('Enviar reporte');
    expect(await screen.findByText('Elige una categoría.')).toBeTruthy();
    await press('Bache');

    await press('Tomar foto');
    expect(await screen.findByText(/Sin permiso para acceder/)).toBeTruthy();
    await press('Elegir de la galería');
    expect(await screen.findByText(/más de 5 MB/)).toBeTruthy();
    await press('Elegir de la galería');
    await press('Usar mi ubicación (GPS)');
    expect(await screen.findByText(/Sin permiso de ubicación/)).toBeTruthy();
    await press('Usar mi ubicación (GPS)');
    expect(await screen.findByText(/17.06000, -96.72000 · Centro/)).toBeTruthy();
    await fireEvent(screen.getByTestId('map'), 'press', { nativeEvent: { coordinate: { latitude: 17.07, longitude: -96.72 } } });
    await fireEvent(screen.getByTestId('marker'), 'dragEnd', { nativeEvent: { coordinate: { latitude: 17.061, longitude: -96.72 } } });

    await press('Enviar reporte');
    await waitFor(() => expect(api.find('POST', '/reports')).toHaveLength(1));
    await waitFor(async () => expect(await queue.list('ana')).toHaveLength(0));
  });

  it('sin conexión deja el reporte pendiente y permite descartarlo', async () => {
    const api = mockApi(baseRoutes(CITIZEN));
    await renderApp(CITIZEN);
    await screen.findByText('Bache en Juárez');
    api.server.offline = true;
    await act(() => queue.add({
      clientId: 'x', userId: 'ana', title: 'Sin red', description: 'd', categoryId: 'c1', createdAt: '',
    }));
    expect(await screen.findByText('Pendiente de enviar')).toBeTruthy();
    expect(await screen.findByText(/mostrando la última copia/)).toBeTruthy();
    await press('Descartar');
    await waitFor(() => expect(screen.queryByText('Sin red')).toBeNull());
  });

  it('marca el rechazo del servidor y deja reintentar; la foto perdida no bloquea', async () => {
    const api = mockApi({ ...baseRoutes(CITIZEN, []), 'POST /reports': fail(400, 'La categoría no existe') });
    await renderApp(CITIZEN);
    await screen.findByText('Todavía no tienes reportes.');
    const base = { userId: 'ana', description: 'd', categoryId: 'c1', createdAt: '', latitude: 17, longitude: -96 };
    await act(() => queue.add({ ...base, clientId: 'x', title: 'Rechazable' }));
    await act(() => queue.add({ ...base, clientId: 'y', title: 'Sin foto', photoUri: 'file:///docs/pending/no.jpg' }));
    await act(async () => { await queue.flush('ana'); });
    expect(await screen.findByText('Rechazado: La categoría no existe')).toBeTruthy();
    expect(screen.getByText('Rechazado: La foto ya no está en el dispositivo')).toBeTruthy();
    await fireEvent.press(screen.getAllByText('Reintentar')[0]);
    await waitFor(() => expect(api.find('POST', '/reports')).toHaveLength(2));
  });

  it('en el detalle comenta y no ve historial ajeno ni herramientas de gestión', async () => {
    const api = mockApi({
      ...baseRoutes(CITIZEN),
      'GET /reports/:id': ok(report({ author: { id: 'otro', name: 'Otro' }, imageUrl: '/uploads/a.png' })),
      'GET /reports/:id/history': fail(403, 'Sin permisos'),
      'GET /reports/:id/comments': ok(paged([{ id: 'k', content: 'Ya vi', reportId: 'r1', author: { id: 'z', name: 'Zoe' }, createdAt: '2026-11-01T10:00:00.000Z' }])),
      'POST /reports/:id/comments': { status: 201, body: {} },
    });
    await renderApp(CITIZEN);
    await press('Bache en Juárez');
    expect(await screen.findByText('Ya vi')).toBeTruthy();
    expect(screen.queryByText('Historial')).toBeNull();
    expect(screen.queryByText('Gestión')).toBeNull();
    expect(screen.getByText('Municipio: Centro')).toBeTruthy();
    await press('Comentar');
    await type('Escribe un comentario', 'Gracias');
    await press('Comentar');
    await waitFor(() => expect(api.find('POST', '/reports/r1/comments')[0].body).toEqual({ content: 'Gracias' }));
  });
});

describe('mapa', () => {
  const reports = [
    report(),
    report({ id: 'r2', title: 'Lejano', longitude: -96.5, status: 'ASSIGNED', assignee: { id: 'op', name: 'Omar Operador' }, category: CATEGORIES[1] }),
  ];

  it('tiene leyenda, límites municipales y filtros', async () => {
    mockApi(baseRoutes(CITIZEN, reports));
    await renderApp(CITIZEN);
    await press('Mapa');
    expect(await screen.findByText('Colores del mapa')).toBeTruthy();
    expect(screen.getByText('Ya tiene responsable, falta iniciar')).toBeTruthy();
    await pressLabel('Leyenda de colores');
    expect(screen.queryByText('Ya tiene responsable, falta iniciar')).toBeNull();

    expect(screen.queryAllByTestId('polygon')).toHaveLength(0);
    await pressLabel('Mostrar límites municipales');
    expect(await screen.findByText('Oriente')).toBeTruthy();
    expect(screen.getAllByTestId('polygon')).toHaveLength(2);
    expect(screen.getByText('Límites OSM')).toBeTruthy();

    // al elegir un municipio solo quedan sus reportes y el mapa se centra en él
    expect(screen.getAllByTestId('marker').length).toBeGreaterThan(2);
    await pressLabel('Municipio: Todos los municipios');
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Oriente' }));
    expect(animateToRegion).toHaveBeenCalledWith(expect.objectContaining({ longitude: expect.closeTo(-96.5) }), 400);
    expect(await screen.findByText('Abierto 0')).toBeTruthy();
    expect(screen.getByText('Asignado 1')).toBeTruthy();
  });

  it('filtra por municipio, estado y autoría, y abre el detalle desde el pin', async () => {
    mockApi({ ...baseRoutes(CITIZEN, reports), 'GET /reports/:id': ok(reports[0]), 'GET /reports/:id/history': ok([]), 'GET /reports/:id/comments': ok(paged([])) });
    await renderApp(CITIZEN);
    await press('Mapa');
    await screen.findByText('Abierto 1');
    await press('Asignado 1');
    expect(screen.getAllByTestId('marker')).toHaveLength(1);
    await press('Asignado 1');
    await press('Solo los míos');
    expect(screen.getAllByTestId('marker')).toHaveLength(2);

    await fireEvent.press(screen.getAllByTestId('marker')[0]);
    expect(await screen.findByText('Ver detalle')).toBeTruthy();
    expect(screen.queryByText('Cambiar estado')).toBeNull();
    await pressLabel('Cerrar');
    await fireEvent.press(screen.getAllByTestId('marker')[0]);
    await press('Ver detalle');
    expect(await screen.findByPlaceholderText('Escribe un comentario')).toBeTruthy();
  });

  it('el admin cambia estado y asigna desde el mapa', async () => {
    const api = mockApi({
      ...baseRoutes(ADMIN, reports),
      'PATCH /reports/:id/status': ok({ ...reports[0], status: 'REJECTED' }),
      'PATCH /reports/:id/assignee': ok({ ...reports[0], status: 'ASSIGNED', assignee: { id: 'op', name: 'Omar Operador' } }),
    });
    await renderApp(ADMIN);
    await press('Mapa');
    expect(await screen.findByLabelText('Sin asignar: 1')).toBeTruthy();
    await fireEvent.press(screen.getAllByTestId('marker')[0]);
    await pressLabel('Asignar a: Sin asignar');
    await press('Omar Operador');
    await waitFor(() => expect(api.find('PATCH', '/reports/r1/assignee')[0].body).toEqual({ assigneeId: 'op' }));

    await pressLabel('Cambiar estado: Asignado');
    expect(screen.queryByRole('menuitem', { name: 'Abierto' })).toBeNull();
    await press('Rechazado');
    await waitFor(() => expect(api.find('PATCH', '/reports/r1/status')[0].body).toEqual({ status: 'REJECTED' }));
  });
});

describe('personal del municipio', () => {
  it('el panel muestra indicadores y abre la lista filtrada', async () => {
    const api = mockApi(baseRoutes(ADMIN));
    await renderApp(ADMIN);
    expect(await screen.findByLabelText('Total: 9')).toBeTruthy();
    expect(screen.getByLabelText('Asignado: 2')).toBeTruthy();
    expect(screen.queryByText('Reportar un problema')).toBeNull();
    await pressLabel('Asignado: 2');
    await waitFor(() => expect(api.find('GET', '/reports').some((c) => c.query.includes('status=ASSIGNED'))).toBe(true));
  });

  it('la lista busca y filtra', async () => {
    const api = mockApi(baseRoutes(OPERATOR));
    await renderApp(OPERATOR);
    await press('Reportes');
    await type('Buscar por título o descripción', 'fuga');
    await waitFor(() => expect(api.find('GET', '/reports').at(-1)!.query).toContain('q=fuga'));
    await fireEvent.press(await screen.findByText('En proceso'));
    await pressLabel('Categoría: Todas las categorías');
    await fireEvent.press((await screen.findAllByText('Alumbrado'))[0]);
    await waitFor(() => expect(api.find('GET', '/reports').at(-1)!.query).toContain('categoryId=c2'));
  });

  it('el operador no gestiona reportes ajenos y no administra', async () => {
    mockApi({
      ...baseRoutes(OPERATOR),
      'GET /reports/:id': ok(report()),
      'GET /reports/:id/history': ok([{ id: 'h', from: null, to: 'PENDING', changedBy: { id: 'ana', name: 'Ana' }, createdAt: '2026-11-01T10:00:00.000Z' }]),
      'GET /reports/:id/comments': ok(paged([])),
    });
    await renderApp(OPERATOR);
    await press('Más');
    expect(screen.queryByText('Usuarios y roles')).toBeNull();
    await press('Mis reportes');
    await screen.findAllByText('Bache en Juárez');
    expect(screen.queryByText('Reportar un problema')).toBeNull();
    await fireEvent.press(screen.getAllByText('Bache en Juárez').at(-1)!);
    expect(await screen.findByText(/Solo puedes cambiar el estado/)).toBeTruthy();
    // un estado antiguo guardado no rompe la pantalla
    expect(screen.getByText(/nov 2026: Abierto$/)).toBeTruthy();
  });

  it('el admin administra categorías', async () => {
    const api = mockApi({
      ...baseRoutes(ADMIN),
      'POST /categories': { status: 201, body: { id: 'c3', name: 'Parques' } },
      'PUT /categories/:id': ok({ id: 'c1', name: 'Baches' }),
      'DELETE /categories/:id': fail(409, 'La categoría tiene reportes asociados'),
    });
    confirmAlerts();
    await renderApp(ADMIN);
    await press('Más');
    await press('Categorías');
    await press('Agregar categoría');
    expect(await screen.findByText(/al menos 2 caracteres/)).toBeTruthy();
    await type('Nueva categoría', 'Parques');
    await press('Agregar categoría');
    await waitFor(() => expect(api.find('POST', '/categories')).toHaveLength(1));
    await pressLabel('Renombrar Bache');
    await press('Cancelar');
    await pressLabel('Renombrar Bache');
    await type('Nuevo nombre', 'Baches');
    await press('Guardar nombre');
    await waitFor(() => expect(api.find('PUT', '/categories/c1')[0].body).toEqual({ name: 'Baches' }));
    await pressLabel('Eliminar Alumbrado');
    expect(await screen.findByText('La categoría tiene reportes asociados')).toBeTruthy();
  });

  it('el admin cambia roles, pero no el propio', async () => {
    const api = mockApi({ ...baseRoutes(ADMIN), 'PATCH /users/:id/role': ok({ ...OPERATOR, role: 'CITIZEN' }) });
    confirmAlerts();
    await renderApp(ADMIN);
    await press('Más');
    await press('Usuarios y roles');
    expect(await screen.findByText('Ada Admin (tú)')).toBeTruthy();
    await type('Buscar por nombre o correo', 'omar');
    await waitFor(() => expect(api.find('GET', '/users').at(-1)!.query).toContain('q=omar'));
    await pressLabel('Rol de Omar Operador: Operador');
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Ciudadano' }));
    await waitFor(() => expect(api.find('PATCH', '/users/op/role')[0].body).toEqual({ role: 'CITIZEN' }));
  });
});
