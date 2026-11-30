import type { ReportStatus, Role } from '@cityfix/shared';

export const STATUS_LABEL: Record<ReportStatus, string> = {
  OPEN: 'Abierto',
  ASSIGNED: 'Asignado',
  IN_PROGRESS: 'En proceso',
  RESOLVED: 'Resuelto',
  REJECTED: 'Rechazado',
};

export const ROLE_LABEL: Record<Role, string> = {
  CITIZEN: 'Ciudadano',
  OPERATOR: 'Operador',
  ADMIN: 'Administrador',
};

const dateFmt = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
export const formatDate = (iso: string) => dateFmt.format(new Date(iso));

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Error inesperado';
}
