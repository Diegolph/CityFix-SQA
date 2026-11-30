import { describe, expect, it } from 'vitest';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from '../../src/App';
import { tokenStorage } from '../../src/api/tokenStorage';
import { CitizenLayout } from '../../src/components/CitizenLayout';
import { Layout } from '../../src/components/Layout';
import { useDocumentTitle } from '../../src/hooks/useDocumentTitle';
import { createStore } from '../../src/store';
import { ADMIN, CITIZEN, OPERATOR, mockApi, ok, paged, renderPage } from '../utils';

describe('Layout del panel', () => {
  it('el admin ve todo; el operador no ve categorías ni usuarios', () => {
    const { unmount } = renderPage(<Layout />, { path: '/', as: ADMIN });
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('link', { name: 'Usuarios' })).toBeInTheDocument();
    expect(screen.getByText(/Administrador/)).toBeInTheDocument();
    unmount();
    renderPage(<Layout />, { path: '/', as: OPERATOR });
    expect(screen.queryByRole('link', { name: 'Categorías' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Vista ciudadana' })).toHaveAttribute('href', '/mis-reportes');
  });

  it('useDocumentTitle actualiza document.title', () => {
    const { rerender } = renderHook(({ title }) => useDocumentTitle(title), { initialProps: { title: 'Reportes' } });
    expect(document.title).toBe('Reportes · CityFix');
    rerender({ title: '' });
    expect(document.title).toBe('CityFix');
  });

  it('cerrar sesión deja la sesión anónima', async () => {
    tokenStorage.set({ accessToken: 'a', refreshToken: 'r'.repeat(30) });
    const api = mockApi({ 'POST /auth/logout': { status: 204 } });
    const { store } = renderPage(<Layout />, { path: '/', as: ADMIN });
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await waitFor(() => expect(store.getState().session.status).toBe('anonymous'));
    expect(api.find('POST', '/auth/logout')).toHaveLength(1);
  });

  it('la barra ciudadana enlaza al panel solo para el personal', async () => {
    const { unmount } = renderPage(<CitizenLayout />, { path: '/mis-reportes', as: CITIZEN });
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    expect(screen.queryByRole('link', { name: 'Panel' })).not.toBeInTheDocument();
    unmount();
    mockApi({ 'POST /auth/logout': { status: 204 } });
    const { store } = renderPage(<CitizenLayout />, { path: '/mis-reportes', as: OPERATOR });
    expect(screen.getByRole('link', { name: 'Panel' })).toHaveAttribute('href', '/');
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await waitFor(() => expect(store.getState().session.status).toBe('anonymous'));
  });
});

describe('App (rutas)', () => {
  const renderApp = (url: string) =>
    render(
      <Provider store={createStore()}>
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <MemoryRouter initialEntries={[url]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <App />
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>,
    );

  const session = (u: typeof ADMIN) => {
    tokenStorage.set({ accessToken: 'old', refreshToken: 'r'.repeat(30) });
    return {
      'POST /auth/refresh': ok({ accessToken: 'a', refreshToken: 's'.repeat(30) }),
      'GET /auth/me': ok(u),
      'GET /reports': ok(paged([])),
      'GET /categories': ok([]),
    };
  };

  it('sin sesión manda al login', async () => {
    mockApi({});
    renderApp('/reports');
    expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('restaura la sesión y un ciudadano que abre el panel termina en sus reportes', async () => {
    mockApi(session(CITIZEN));
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Mis reportes' })).toBeInTheDocument();
  });

  it('el personal entra al panel', async () => {
    mockApi(session(OPERATOR));
    renderApp('/reports');
    expect(await screen.findByRole('heading', { name: 'Reportes' })).toBeInTheDocument();
  });

  it('ruta desconocida muestra 404', async () => {
    mockApi({});
    renderApp('/no/existe');
    expect(await screen.findByText('Página no encontrada')).toBeInTheDocument();
  });
});
