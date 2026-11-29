import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ReportDto, Role, UserDto } from '@cityfix/shared';
import { RequireRole } from '../src/components/RequireRole';
import { can } from '../src/lib/permissions';
import { createStore } from '../src/store';
import { login } from '../src/store/sessionSlice';

const u = (id: string, role: Role): UserDto => ({ id, role, name: id, email: `${id}@t.local`, createdAt: '' });
const report = (assigneeId: string | null) =>
  ({ assignee: assigneeId ? { id: assigneeId, name: assigneeId } : null }) as ReportDto;

describe('permisos', () => {
  it('admin cambia cualquier estado; operador solo los suyos', () => {
    expect(can.changeStatus(u('a', 'ADMIN'), report(null))).toBe(true);
    expect(can.changeStatus(u('op', 'OPERATOR'), report('op'))).toBe(true);
    expect(can.changeStatus(u('op', 'OPERATOR'), report('otro'))).toBe(false);
    expect(can.changeStatus(u('op', 'OPERATOR'), report(null))).toBe(false);
    expect(can.manageCatalog(u('op', 'OPERATOR'))).toBe(false);
    expect(can.manageCatalog(u('a', 'ADMIN'))).toBe(true);
  });

  const renderUsers = (role: Role) => {
    const store = createStore();
    store.dispatch(login.fulfilled(u('x', role), '', { email: '', password: '' }));
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/users']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/" element={<p>dashboard</p>} />
            <Route path="/users" element={<RequireRole roles={['ADMIN']}><p>usuarios</p></RequireRole>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );
  };

  it('RequireRole manda al dashboard a un operador que abre una sección de admin', () => {
    renderUsers('OPERATOR');
    expect(screen.queryByText('usuarios')).not.toBeInTheDocument();
    expect(screen.getByText('dashboard')).toBeInTheDocument();
  });

  it('RequireRole deja pasar al admin', () => {
    renderUsers('ADMIN');
    expect(screen.getByText('usuarios')).toBeInTheDocument();
  });
});
