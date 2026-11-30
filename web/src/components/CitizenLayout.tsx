import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Icon } from './Icon';
import { Loading } from './States';
import { can, useCurrentUser } from '../lib/permissions';
import { useAppDispatch } from '../store';
import { isStaff, logout } from '../store/sessionSlice';

export function CitizenLayout() {
  const user = useCurrentUser();
  const dispatch = useAppDispatch();

  return (
    <div className="citizen-shell">
      <a href="#main-content" className="skip-link">Saltar al contenido</a>
      <header className="topbar">
        <div className="brand"><span className="brand-mark"><Icon name="city" /></span>CityFix</div>
        <nav>
          <NavLink to="/mis-reportes" end><Icon name="list" />Mis reportes</NavLink>
          <NavLink to="/mis-reportes/mapa"><Icon name="map" />Mapa</NavLink>
          {can.createReport(user) && <NavLink to="/mis-reportes/nuevo"><Icon name="plus" />Nuevo reporte</NavLink>}
          {isStaff(user) && <NavLink to="/"><Icon name="dashboard" />Panel</NavLink>}
        </nav>
        <div className="topbar-user">
          <span>{user?.name}</span>
          <button className="btn btn-ghost" onClick={() => void dispatch(logout())}><Icon name="logout" />Cerrar sesión</button>
        </div>
      </header>
      <main id="main-content" className="content citizen-content" tabIndex={-1}>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
