import { NavLink, Outlet } from 'react-router-dom';
import { ROLE_LABEL } from '../lib/format';
import { can, useCurrentUser } from '../lib/permissions';
import { useAppDispatch } from '../store';
import { logout } from '../store/sessionSlice';

export function Layout() {
  const user = useCurrentUser();
  const dispatch = useAppDispatch();
  const admin = can.manageCatalog(user);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">CityFix <small>Panel</small></div>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/reports" end>Reportes</NavLink>
          {admin && <NavLink to="/categories">Categorías</NavLink>}
          {admin && <NavLink to="/users">Usuarios</NavLink>}
          <NavLink to="/mis-reportes">Vista ciudadana</NavLink>
        </nav>
        <div className="sidebar-user">
          <span title={user?.email}>{user?.name} <small>· {user && ROLE_LABEL[user.role]}</small></span>
          <button className="btn btn-ghost" onClick={() => void dispatch(logout())}>Cerrar sesión</button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
