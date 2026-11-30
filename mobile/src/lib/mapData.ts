import type { MapReport, Report, ReportStatus } from '../types';
import { statusOf } from './format';

/** Sin resolver: abierto, asignado o en proceso. */
export const isOpen = (r: Report) => !['RESOLVED', 'REJECTED'].includes(statusOf(r.status));

export const hasPoint = (r: Report): r is MapReport => r.latitude !== null && r.longitude !== null;

const DAY = 86_400_000;
export const ageDays = (iso: string, now = Date.now()) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / DAY));
export function ageLabel(iso: string, now = Date.now()) {
  const d = ageDays(iso, now);
  return d === 0 ? 'hoy' : d === 1 ? '1 día' : `${d} días`;
}

export function countByStatus(reports: Report[]): Record<ReportStatus, number> {
  const counts: Record<ReportStatus, number> = { OPEN: 0, ASSIGNED: 0, IN_PROGRESS: 0, RESOLVED: 0, REJECTED: 0 };
  for (const r of reports) counts[statusOf(r.status)]++;
  return counts;
}

export function summarize(reports: Report[], now = Date.now()) {
  const open = reports.filter(isOpen);
  return {
    total: reports.length,
    open: open.length,
    unassigned: open.filter((r) => !r.assignee).length,
    stale: open.filter((r) => ageDays(r.createdAt, now) > 7).length,
  };
}

export interface ReportFilter {
  status?: string;
  categoryId?: string;
  /** id del responsable, o `none` para sin asignar */
  assigneeId?: string;
  authorId?: string;
}

export const filterReports = <T extends Report>(reports: T[], f: ReportFilter): T[] =>
  reports.filter(
    (r) =>
      (!f.status || statusOf(r.status) === f.status) &&
      (!f.categoryId || r.category.id === f.categoryId) &&
      (!f.authorId || r.author.id === f.authorId) &&
      (!f.assigneeId || (f.assigneeId === 'none' ? !r.assignee : r.assignee?.id === f.assigneeId)),
  );
