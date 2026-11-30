import type { ReportStatus, Role } from '../types';

export const STATUSES: ReportStatus[] = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'];

// Tonos que Google Maps puede pintar en un pin, para que la leyenda coincida con el mapa.
export const STATUS: Record<ReportStatus, { label: string; color: string; meaning: string }> = {
  OPEN: { label: 'Abierto', color: '#d97706', meaning: 'Reportado, sin responsable' },
  ASSIGNED: { label: 'Asignado', color: '#7c3aed', meaning: 'Ya tiene responsable, falta iniciar' },
  IN_PROGRESS: { label: 'En proceso', color: '#2563eb', meaning: 'El municipio lo está atendiendo' },
  RESOLVED: { label: 'Resuelto', color: '#15803d', meaning: 'El problema quedó solucionado' },
  REJECTED: { label: 'Rechazado', color: '#b91c1c', meaning: 'No procede o está duplicado' },
};

/** Las copias guardadas sin conexión pueden traer estados antiguos (PENDING) o desconocidos. */
export const statusOf = (raw: string): ReportStatus => ((STATUSES as string[]).includes(raw) ? (raw as ReportStatus) : 'OPEN');

/** Estados que se pueden elegir: ASSIGNED exige responsable y OPEN exige no tenerlo. */
export const selectableStatuses = (current: ReportStatus, hasAssignee: boolean) =>
  STATUSES.filter((s) => s === current || (hasAssignee ? s !== 'OPEN' : s !== 'ASSIGNED'));

export const ROLE_LABEL: Record<Role, string> = { CITIZEN: 'Ciudadano', OPERATOR: 'Operador', ADMIN: 'Administrador' };

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Error inesperado');
