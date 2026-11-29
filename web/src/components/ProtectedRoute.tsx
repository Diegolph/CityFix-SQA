import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '../store';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status, loggedOut } = useAppSelector((s) => s.session);
  const location = useLocation();

  if (status === 'idle' || status === 'restoring') {
    return <div className="center-screen" role="status">Cargando sesión…</div>;
  }
  if (status !== 'authenticated') {
    // Si la sesión expiró (o es un enlace directo) volvemos a esta página tras el login;
    // si cerró sesión a propósito, no: quien entre después va a su propio inicio.
    return <Navigate to="/login" replace state={loggedOut ? undefined : { from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}
