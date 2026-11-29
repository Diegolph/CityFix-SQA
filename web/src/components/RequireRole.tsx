import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { Role } from '@cityfix/shared';
import { useCurrentUser } from '../lib/permissions';

/** Sección restringida: quien no tenga el rol se va a `redirectTo`
 *  (p. ej. un operador que abre un enlace de admin vuelve al dashboard). */
export function RequireRole({ roles, children, redirectTo = '/' }: { roles: Role[]; children: ReactNode; redirectTo?: string }) {
  const user = useCurrentUser();
  if (!user || !roles.includes(user.role)) return <Navigate to={redirectTo} replace />;
  return <>{children}</>;
}
