import type { ReportDto, ReportStatus, UserDto } from '@cityfix/shared';
import { useAppSelector } from '../store';

/** Reglas de UI; el backend vuelve a validar todo. */
export const can = {
  manageCatalog: (u: UserDto | null) => u?.role === 'ADMIN', // categorías, usuarios, asignar, eliminar
  createReport: (u: UserDto | null) => u?.role === 'CITIZEN',
  changeStatus: (u: UserDto | null, r: ReportDto) =>
    u?.role === 'ADMIN' || (u?.role === 'OPERATOR' && r.assignee?.id === u.id),
};

/** El estado y el responsable van juntos: "Asignado" lo exige y "Abierto" no lo admite. */
export const statusBlocked = (r: ReportDto, s: ReportStatus) =>
  s !== r.status && ((s === 'ASSIGNED' && !r.assignee) || (s === 'OPEN' && Boolean(r.assignee)));

export const useCurrentUser = () => useAppSelector((s) => s.session.user);
