import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import { createStore } from '../src/store';
import { login, logout, sessionExpired } from '../src/store/sessionSlice';

function LoginProbe() {
  const from = (useLocation().state as { from?: string } | null)?.from;
  return <p>login page{from ? ` from ${from}` : ''}</p>;
}

function renderAt(store: ReturnType<typeof createStore>) {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/reports']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route path="/reports" element={<ProtectedRoute><p>secret</p></ProtectedRoute>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
}

describe('ProtectedRoute', () => {
  it('muestra carga mientras se restaura la sesión', () => {
    renderAt(createStore());
    expect(screen.getByRole('status')).toHaveTextContent('Cargando sesión');
  });

  it('si la sesión expiró, el login recuerda a dónde volver', () => {
    const store = createStore();
    store.dispatch(sessionExpired());
    renderAt(store);
    expect(screen.getByText('login page from /reports')).toBeInTheDocument();
  });

  it('tras cerrar sesión a propósito, el login no recuerda la página anterior', () => {
    const store = createStore();
    store.dispatch(logout.fulfilled(undefined, ''));
    renderAt(store);
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('muestra el contenido si hay sesión', () => {
    const store = createStore();
    store.dispatch(login.fulfilled({ id: '1', name: 'A', email: 'a@b.c', role: 'ADMIN', createdAt: '' }, '', { email: '', password: '' }));
    renderAt(store);
    expect(screen.getByText('secret')).toBeInTheDocument();
  });
});
