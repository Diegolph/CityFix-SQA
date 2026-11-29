import type { ReportDto, UserDto } from '@cityfix/shared';
import { useAppSelector } from '../store';

/** Reglas de UI; el backend vuelve a validar todo. */
export const can = {
  manageCatalog: (u: UserDto | null) => u?.role === 'ADMIN', // categorías, usuarios, asignar, eliminar
  changeStatus: (u: UserDto | null, r: ReportDto) =>
    u?.role === 'ADMIN' || (u?.role === 'OPERATOR' && r.assignee?.id === u.id),
};

export const useCurrentUser = () => useAppSelector((s) => s.session.user);
