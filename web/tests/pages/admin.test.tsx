import { beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CategoriesPage } from '../../src/pages/CategoriesPage';
import { UsersPage } from '../../src/pages/UsersPage';
import { ADMIN, CATEGORIES, CITIZEN, OPERATOR, apiError, mockApi, ok, paged, renderPage } from '../utils';

let confirmSpy: MockInstance<typeof window.confirm>;
beforeEach(() => {
  confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
});

describe('CategoriesPage', () => {
  it('crea, valida y muestra conflictos', async () => {
    const api = mockApi({
      'GET /categories': ok(CATEGORIES),
      'POST /categories': (c) =>
        (c.body as { name: string }).name === 'Bache' ? apiError(409, 'CONFLICT', 'La categoría ya existe') : { status: 201, body: { id: 'c3', name: 'Parques' } },
    });
    renderPage(<CategoriesPage />, { path: '/categories' });
    await screen.findByText('Alumbrado');
    const input = screen.getByLabelText('Nueva categoría');

    await userEvent.type(input, 'a');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(screen.getByText('El nombre debe tener entre 2 y 60 caracteres.')).toBeInTheDocument();
    expect(api.find('POST', '/categories')).toHaveLength(0);

    await userEvent.clear(input);
    await userEvent.type(input, 'Bache');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(await screen.findByText('La categoría ya existe')).toBeInTheDocument();

    await userEvent.clear(input);
    await userEvent.type(input, 'Parques');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    await waitFor(() => expect(input).toHaveValue(''));
    expect(api.find('POST', '/categories').at(-1)!.body).toEqual({ name: 'Parques' });
  });

  it('edita, cancela y elimina; avisa si tiene reportes', async () => {
    const api = mockApi({
      'GET /categories': ok(CATEGORIES),
      'PUT /categories/:id': ok({ id: 'c1', name: 'Baches' }),
      'DELETE /categories/:id': (c) => (c.params[0] === 'c1' ? apiError(409, 'CONFLICT', 'La categoría tiene reportes asociados') : { status: 204 }),
    });
    renderPage(<CategoriesPage />, { path: '/categories' });
    await screen.findByText('Alumbrado');
    const [editBache] = screen.getAllByRole('button', { name: 'Editar' });

    await userEvent.click(editBache!);
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]!);
    const field = screen.getByLabelText('Nombre de la categoría');
    await userEvent.clear(field);
    await userEvent.type(field, 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByText('El nombre debe tener entre 2 y 60 caracteres.')).toBeInTheDocument();
    await userEvent.clear(field);
    await userEvent.type(field, 'Baches');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(api.find('PUT', '/categories/c1')[0]?.body).toEqual({ name: 'Baches' }));

    await userEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]!);
    expect(await screen.findByText('La categoría tiene reportes asociados')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[1]!);
    await waitFor(() => expect(api.find('DELETE', '/categories/c2')).toHaveLength(1));
  });

  it('muestra carga, vacío y error si falla la petición', async () => {
    mockApi({ 'GET /categories': ok([]) });
    const { unmount } = renderPage(<CategoriesPage />, { path: '/categories' });
    expect(screen.getByText('Cargando…')).toBeInTheDocument();
    expect(await screen.findByText('Todavía no hay categorías.')).toBeInTheDocument();
    unmount();

    mockApi({ 'GET /categories': apiError(500, 'ERROR') });
    renderPage(<CategoriesPage />, { path: '/categories' });
    expect(await screen.findByText('No se pudieron cargar las categorías.')).toBeInTheDocument();
  });
});

describe('UsersPage', () => {
  const routes = (assigned = 2) => ({
    'GET /users': ok(paged([ADMIN, OPERATOR, CITIZEN])),
    'GET /reports': ok(paged([], assigned)),
    'PATCH /users/:id/role': ok({ ...OPERATOR, role: 'CITIZEN' }),
  });

  it('al bajar a ciudadano avisa cuántos reportes perderá', async () => {
    const api = mockApi(routes(2));
    renderPage(<UsersPage />, { path: '/users' });
    await userEvent.selectOptions(await screen.findByLabelText('Rol de Operador'), 'CITIZEN');
    await waitFor(() => expect(api.find('PATCH', '/users/op/role')[0]?.body).toEqual({ role: 'CITIZEN' }));
    expect(api.find('GET', '/reports')[0]!.query.get('assigneeId')).toBe('op');
    expect(confirmSpy.mock.calls[0]![0]).toContain('Tiene 2 reportes asignados');
  });

  it('si cancela no cambia nada; ascender no consulta reportes', async () => {
    const api = mockApi(routes());
    confirmSpy.mockReturnValue(false);
    renderPage(<UsersPage />, { path: '/users' });
    await userEvent.selectOptions(await screen.findByLabelText('Rol de Ana'), 'OPERATOR');
    expect(api.find('GET', '/reports')).toHaveLength(0);
    expect(api.find('PATCH', '/users/ana/role')).toHaveLength(0);
  });

  it('no deja cambiar el propio rol y filtra por rol y búsqueda', async () => {
    const api = mockApi(routes());
    renderPage(<UsersPage />, { path: '/users' });
    expect(await screen.findByLabelText('Rol de Admin')).toBeDisabled();
    expect(screen.getByText('(tú)')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Rol'), 'OPERATOR');
    await waitFor(() => expect(api.find('GET', '/users').at(-1)!.query.get('role')).toBe('OPERATOR'));
    await userEvent.type(screen.getByLabelText('Buscar usuario'), 'ana');
    await waitFor(() => expect(api.find('GET', '/users').at(-1)!.query.get('q')).toBe('ana'));
  });

  it('muestra el error del servidor', async () => {
    mockApi({ ...routes(0), 'PATCH /users/:id/role': apiError(400, 'BAD_REQUEST', 'No puedes cambiar tu propio rol') });
    renderPage(<UsersPage />, { path: '/users' });
    await userEvent.selectOptions(await screen.findByLabelText('Rol de Operador'), 'ADMIN');
    expect(await screen.findByText('No puedes cambiar tu propio rol')).toBeInTheDocument();
  });
});
