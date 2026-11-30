import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Icon } from './Icon';
import { Loading } from './States';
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
      <a href="#main-content" className="skip-link">Saltar al contenido</a>
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><Icon name="city" /></span>CityFix <small>Panel</small></div>
        <nav>
          <NavLink to="/" end><Icon name="dashboard" />Dashboard</NavLink>
          <NavLink to="/mapa"><Icon name="map" />Mapa</NavLink>
          <NavLink to="/reports" end><Icon name="list" />Reportes</NavLink>
          {admin && <NavLink to="/categories"><Icon name="tag" />Categorías</NavLink>}
          {admin && <NavLink to="/users"><Icon name="users" />Usuarios</NavLink>}
          <NavLink to="/mis-reportes"><Icon name="eye" />Vista ciudadana</NavLink>
        </nav>
        <div className="sidebar-user">
          <div className="sidebar-who">
            <span className="avatar" aria-hidden="true">{user?.name.charAt(0)}</span>
            <span title={user?.email}>{user?.name} <small>· {user && ROLE_LABEL[user.role]}</small></span>
          </div>
          <button className="btn btn-ghost" onClick={() => void dispatch(logout())}><Icon name="logout" />Cerrar sesión</button>
        </div>
      </aside>
      <main id="main-content" className="content" tabIndex={-1}>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
