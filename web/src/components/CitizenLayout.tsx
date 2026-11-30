import { NavLink, Outlet } from 'react-router-dom';
import { useCurrentUser } from '../lib/permissions';
import { useAppDispatch } from '../store';
import { isStaff, logout } from '../store/sessionSlice';

export function CitizenLayout() {
  const user = useCurrentUser();
  const dispatch = useAppDispatch();

  return (
    <div className="citizen-shell">
      <a href="#main-content" className="skip-link">Saltar al contenido</a>
      <header className="topbar">
        <div className="brand">CityFix</div>
        <nav>
          <NavLink to="/mis-reportes" end>Mis reportes</NavLink>
          <NavLink to="/mis-reportes/mapa">Mapa</NavLink>
          <NavLink to="/mis-reportes/nuevo">Nuevo reporte</NavLink>
          {isStaff(user) && <NavLink to="/">Panel</NavLink>}
        </nav>
        <div className="topbar-user">
          <span>{user?.name}</span>
          <button className="btn btn-ghost" onClick={() => void dispatch(logout())}>Cerrar sesión</button>
        </div>
      </header>
      <main id="main-content" className="content citizen-content" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
