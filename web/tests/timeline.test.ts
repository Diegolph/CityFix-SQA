import { describe, expect, it } from 'vitest';
import type { AssignmentHistoryDto, StatusHistoryDto } from '@cityfix/shared';
import { assignmentTitle, buildTimeline, roleChangeMessage } from '../src/lib/timeline';

const ana = { id: 'a', name: 'Ana' };
const beto = { id: 'b', name: 'Beto' };
const admin = { id: 'x', name: 'Admin' };
const asg = (p: Partial<AssignmentHistoryDto>): AssignmentHistoryDto =>
  ({ id: '1', from: null, to: null, changedBy: admin, reason: 'MANUAL', createdAt: '2026-01-01T10:00:00.000Z', ...p });

describe('timeline', () => {
  it('describe cada tipo de cambio de responsable', () => {
    expect(assignmentTitle(asg({ to: ana }))).toBe('Asignado a Ana');
    expect(assignmentTitle(asg({ from: ana, to: beto }))).toBe('Reasignado de Ana a Beto');
    expect(assignmentTitle(asg({ from: ana }))).toBe('Se quitó a Ana');
    expect(assignmentTitle(asg({ from: ana, reason: 'ROLE_CHANGE' }))).toBe('Se quitó a Ana (dejó de ser operador)');
  });

  it('mezcla estados y asignaciones en orden cronológico', () => {
    const status: StatusHistoryDto[] = [
      { id: 's1', from: null, to: 'PENDING', changedBy: ana, createdAt: '2026-01-01T09:00:00.000Z' },
      { id: 's2', from: 'PENDING', to: 'IN_PROGRESS', changedBy: beto, createdAt: '2026-01-01T11:00:00.000Z' },
    ];
    const t = buildTimeline(status, [asg({ to: beto })]);
    expect(t.map((e) => e.title)).toEqual(['Creado como Pendiente', 'Asignado a Beto', 'Pendiente → En proceso']);
    expect(t.map((e) => e.kind)).toEqual(['status', 'assignment', 'status']);
    expect(buildTimeline()).toEqual([]);
  });
});

describe('aviso al cambiar rol', () => {
  it('avisa cuántos reportes perderá al bajar a ciudadano', () => {
    expect(roleChangeMessage('Ana', 'OPERATOR', 'CITIZEN', 3)).toContain('Tiene 3 reportes asignados: quedarán sin asignar');
    expect(roleChangeMessage('Ana', 'OPERATOR', 'CITIZEN', 1)).toContain('Tiene 1 reporte asignado: quedará sin asignar');
    expect(roleChangeMessage('Ana', 'OPERATOR', 'CITIZEN', 0)).not.toContain('asignad');
    expect(roleChangeMessage('Ana', 'OPERATOR', 'CITIZEN', null)).toContain('No se pudo comprobar');
  });

  it('no menciona reportes si no baja a ciudadano', () => {
    expect(roleChangeMessage('Ana', 'CITIZEN', 'OPERATOR', 0)).toBe('¿Cambiar a Ana a Operador? Tendrá que volver a iniciar sesión.');
    expect(roleChangeMessage('Ana', 'OPERATOR', 'ADMIN', 5)).not.toContain('reporte');
  });
});
