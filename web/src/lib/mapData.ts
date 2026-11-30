import type { ReportDto, ReportStatus } from '@cityfix/shared';

export const OAXACA: [number, number] = [17.0654, -96.7236];

export const STATUS_COLOR: Record<ReportStatus, string> = {
  OPEN: '#d97706',
  ASSIGNED: '#7c3aed',
  IN_PROGRESS: '#2563eb',
  RESOLVED: '#15803d',
  REJECTED: '#b91c1c',
};

export type MappedReport = ReportDto & { latitude: number; longitude: number };

export const hasPoint = (r: ReportDto): r is MappedReport => r.latitude != null && r.longitude != null;

/** Sin resolver: todavía requiere trabajo del municipio. */
export const isOpen = (r: ReportDto) => r.status === 'OPEN' || r.status === 'ASSIGNED' || r.status === 'IN_PROGRESS';

const DAY = 86_400_000;
export const ageDays = (iso: string, now = Date.now()) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / DAY));

export function ageLabel(iso: string, now = Date.now()) {
  const d = ageDays(iso, now);
  return d === 0 ? 'hoy' : d === 1 ? '1 día' : `${d} días`;
}

/** Lo que está sin resolver y sin responsable pesa más en el mapa de calor. */
export const heatPoints = (reports: ReportDto[]): [number, number, number][] =>
  reports.filter(hasPoint).map((r) => [r.latitude, r.longitude, !isOpen(r) ? 0.3 : r.assignee ? 0.7 : 1]);

export function countByStatus(reports: ReportDto[]): Record<ReportStatus, number> {
  const counts: Record<ReportStatus, number> = { OPEN: 0, ASSIGNED: 0, IN_PROGRESS: 0, RESOLVED: 0, REJECTED: 0 };
  for (const r of reports) counts[r.status]++;
  return counts;
}

export function summarize(reports: ReportDto[], now = Date.now()) {
  const open = reports.filter(isOpen);
  return {
    total: reports.length,
    open: open.length,
    unassigned: open.filter((r) => !r.assignee).length,
    stale: open.filter((r) => ageDays(r.createdAt, now) > 7).length,
    avgOpenDays: open.length ? Math.round(open.reduce((sum, r) => sum + ageDays(r.createdAt, now), 0) / open.length) : 0,
  };
}

export const withinDays = (reports: ReportDto[], days: number | undefined, now = Date.now()) =>
  days ? reports.filter((r) => now - new Date(r.createdAt).getTime() <= days * DAY) : reports;
