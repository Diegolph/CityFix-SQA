// Mismas reglas que web/src/lib/permissions.ts; el backend vuelve a validar todo.
import type { Report, User } from '../types';

export const isStaff = (u: User | null) => u?.role === 'ADMIN' || u?.role === 'OPERATOR';

export const can = {
  manageCatalog: (u: User | null) => u?.role === 'ADMIN', // categorías, usuarios, asignar
  changeStatus: (u: User | null, r: Report) =>
    u?.role === 'ADMIN' || (u?.role === 'OPERATOR' && r.assignee?.id === u.id),
};
