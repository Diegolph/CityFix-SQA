import type { AssignmentHistoryDto, Role, StatusHistoryDto } from '@cityfix/shared';
import { ROLE_LABEL, STATUS_LABEL } from './format';

export interface TimelineEntry {
  id: string;
  at: string;
  title: string;
  by: string;
  kind: 'status' | 'assignment';
}

export function assignmentTitle(a: AssignmentHistoryDto): string {
  if (a.to && a.from) return `Reasignado de ${a.from.name} a ${a.to.name}`;
  if (a.to) return `Asignado a ${a.to.name}`;
  const who = a.from?.name ?? 'el responsable';
  return a.reason === 'ROLE_CHANGE' ? `Se quitó a ${who} (dejó de ser operador)` : `Se quitó a ${who}`;
}

/** Une el historial de estados y el de asignaciones en una sola línea de tiempo, de más antiguo a más nuevo. */
export function buildTimeline(status: StatusHistoryDto[] = [], assignments: AssignmentHistoryDto[] = []): TimelineEntry[] {
  return [
    ...status.map((h) => ({
      id: `s-${h.id}`,
      at: h.createdAt,
      kind: 'status' as const,
      by: h.changedBy.name,
      title: h.from ? `${STATUS_LABEL[h.from]} → ${STATUS_LABEL[h.to]}` : `Creado como ${STATUS_LABEL[h.to]}`,
    })),
    ...assignments.map((a) => ({ id: `a-${a.id}`, at: a.createdAt, kind: 'assignment' as const, by: a.changedBy.name, title: assignmentTitle(a) })),
  ].sort((x, y) => x.at.localeCompare(y.at));
}

/** Texto de confirmación al cambiar un rol. `assigned` = reportes que tiene a su cargo (null = no se pudo saber). */
export function roleChangeMessage(name: string, current: Role, next: Role, assigned: number | null): string {
  let msg = `¿Cambiar a ${name} a ${ROLE_LABEL[next]}? Tendrá que volver a iniciar sesión.`;
  if (next !== 'CITIZEN' || current === 'CITIZEN') return msg;
  if (assigned === null) {
    msg += '\n\nNo se pudo comprobar si tiene reportes asignados. Si los tiene, quedarán sin asignar.';
  } else if (assigned > 0) {
    const n = assigned === 1 ? '1 reporte asignado' : `${assigned} reportes asignados`;
    msg += `\n\nTiene ${n}: quedará${assigned === 1 ? '' : 'n'} sin asignar y se registrará en su historial.`;
  }
  return msg;
}
