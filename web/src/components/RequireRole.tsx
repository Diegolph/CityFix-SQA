import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { Role } from '@cityfix/shared';
import { useCurrentUser } from '../lib/permissions';

/** Sección restringida: quien no tenga el rol vuelve al dashboard (p. ej. un operador que entra con un enlace de admin). */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const user = useCurrentUser();
  if (!user || !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
