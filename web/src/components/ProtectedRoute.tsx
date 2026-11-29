import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '../store';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status } = useAppSelector((s) => s.session);
  const location = useLocation();

  if (status === 'idle' || status === 'restoring') {
    return <div className="center-screen" role="status">Cargando sesión…</div>;
  }
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}
