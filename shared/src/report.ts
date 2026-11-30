import { z } from 'zod';
import { paginationSchema } from './common';

/** Reporte nuevo = OPEN. Asignar responsable lo pasa a ASSIGNED y quitarlo lo regresa a OPEN. */
export const REPORT_STATUSES = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

const coerceCoord = (emptyValue: undefined | null) => (v: unknown) => {
  if (v === undefined) return undefined;
  if (v === null) return emptyValue;
  if (typeof v === 'string') {
    const trimmed = v.trim();
    return trimmed === '' ? emptyValue : Number(trimmed);
  }
  return v;
};

const optionalCoord = (min: number, max: number) =>
  z.preprocess(coerceCoord(undefined), z.number().finite().min(min).max(max).optional());

const nullableCoord = (min: number, max: number) =>
  z.preprocess(coerceCoord(null), z.number().finite().min(min).max(max).nullable().optional());

// Se usa también con multipart/form-data, por eso coerce en lat/lng.
export const createReportSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().min(10).max(2000),
    categoryId: z.string().uuid(),
    latitude: optionalCoord(-90, 90),
    longitude: optionalCoord(-180, 180),
    /** Clave de idempotencia opcional para reintentos desde móvil. */
    clientId: z.string().uuid().optional(),
  })
  .refine((v) => (v.latitude === undefined) === (v.longitude === undefined), {
    message: 'Indica latitud y longitud juntas',
    path: ['longitude'],
  });
export type CreateReportDto = z.infer<typeof createReportSchema>;

export const updateReportSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    categoryId: z.string().uuid().optional(),
    latitude: nullableCoord(-90, 90),
    longitude: nullableCoord(-180, 180),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Nada que actualizar')
  .refine(
    (v) => {
      if (v.latitude === undefined && v.longitude === undefined) return true;
      if (v.latitude === null && v.longitude === null) return true;
      return typeof v.latitude === 'number' && typeof v.longitude === 'number';
    },
    { message: 'Indica latitud y longitud juntas', path: ['longitude'] },
  );
export type UpdateReportDto = z.infer<typeof updateReportSchema>;

export const updateStatusSchema = z.object({ status: z.enum(REPORT_STATUSES) });
export type UpdateStatusDto = z.infer<typeof updateStatusSchema>;

/** `null` quita la asignación. */
export const assignReportSchema = z.object({ assigneeId: z.string().uuid().nullable() });
export type AssignReportDto = z.infer<typeof assignReportSchema>;

export const listReportsSchema = paginationSchema.extend({
  status: z.enum(REPORT_STATUSES).optional(),
  categoryId: z.string().uuid().optional(),
  authorId: z.string().uuid().optional(),
  /** UUID del responsable, o `none` para los reportes sin asignar. */
  assigneeId: z.union([z.string().uuid(), z.literal('none')]).optional(),
  q: z.string().trim().min(1).max(100).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'status']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});
export type ListReportsQuery = z.infer<typeof listReportsSchema>;

/** Mapa: mismos filtros, sin paginación. */
export const mapReportsSchema = listReportsSchema.omit({ page: true, limit: true, sortBy: true, order: true });
export type MapReportsQuery = z.infer<typeof mapReportsSchema>;
export const MAP_REPORTS_LIMIT = 1000;

export interface ReportDto {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  status: ReportStatus;
  category: { id: string; name: string };
  author: { id: string; name: string };
  assignee: { id: string; name: string } | null;
  commentsCount: number;
  createdAt: string;
  updatedAt: string;
}

export const ASSIGNMENT_REASONS = ['MANUAL', 'ROLE_CHANGE'] as const;
export type AssignmentReason = (typeof ASSIGNMENT_REASONS)[number];

/** Cambio de responsable. `from`/`to` null = sin asignar. */
export interface AssignmentHistoryDto {
  id: string;
  from: { id: string; name: string } | null;
  to: { id: string; name: string } | null;
  changedBy: { id: string; name: string };
  reason: AssignmentReason;
  createdAt: string;
}

export interface StatusHistoryDto {
  id: string;
  from: ReportStatus | null;
  to: ReportStatus;
  changedBy: { id: string; name: string };
  createdAt: string;
}
