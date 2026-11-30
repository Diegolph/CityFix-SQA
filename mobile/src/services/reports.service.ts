import { cached } from '../offline/cache';
import type {
  Category, Comment, MapReport, MunicipalitiesDto, Paginated, Report, ReportsByCategoryDto, ReportsByStatusDto,
  ReportStatus, Role, StatusHistory, User,
} from '../types';
import { api, ApiError } from './api';

export interface ListFilter {
  status?: string; categoryId?: string; assigneeId?: string; authorId?: string; q?: string;
  page?: number; limit?: number; sortBy?: 'createdAt' | 'updatedAt'; order?: 'asc' | 'desc';
}

// URLSearchParams de React Native no es completo: se arma a mano
export const query = (params: object) => {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
};

export const reportsService = {
  list: (filter: ListFilter) => {
    const path = `/reports${query(filter)}`;
    return cached(`list:${path}`, () => api.request<Paginated<Report>>(path));
  },
  map: () => cached('map', () => api.request<MapReport[]>('/reports/map')),
  municipalities: () => cached('municipalities', () => api.request<MunicipalitiesDto>('/geo/municipalities')),
  categories: () => cached('categories', () => api.request<Category[]>('/categories')),
  detail: (id: string) =>
    cached(`report:${id}`, async () => {
      const [report, history, comments] = await Promise.all([
        api.request<Report>(`/reports/${id}`),
        // solo el personal y el autor pueden ver el historial
        api.request<StatusHistory[]>(`/reports/${id}/history`).catch((e: unknown) => {
          if (e instanceof ApiError && e.status === 403) return null;
          throw e;
        }),
        api.request<Paginated<Comment>>(`/reports/${id}/comments?limit=100`),
      ]);
      return { report, history, comments: comments.data };
    }),
  comment: (id: string, content: string) =>
    api.request<Comment>(`/reports/${id}/comments`, { method: 'POST', body: { content } }),
};

/** Operaciones del personal del municipio. Requieren conexión. */
export const staffService = {
  statsByStatus: () => cached('stats:status', () => api.request<ReportsByStatusDto>('/stats/reports-by-status')),
  statsByCategory: () => cached('stats:category', () => api.request<ReportsByCategoryDto[]>('/stats/reports-by-category')),
  changeStatus: (id: string, status: ReportStatus) =>
    api.request<Report>(`/reports/${id}/status`, { method: 'PATCH', body: { status } }),
  assign: (id: string, assigneeId: string | null) =>
    api.request<Report>(`/reports/${id}/assignee`, { method: 'PATCH', body: { assigneeId } }),
  /** Operadores y administradores asignables (solo lo puede pedir un admin). */
  async assignable() {
    const [ops, admins] = await Promise.all([
      api.request<Paginated<User>>('/users?role=OPERATOR&limit=100'),
      api.request<Paginated<User>>('/users?role=ADMIN&limit=100'),
    ]);
    return [...ops.data, ...admins.data];
  },
  users: (filter: { q?: string; role?: string; page?: number }) =>
    api.request<Paginated<User>>(`/users${query({ ...filter, limit: 20 })}`),
  updateRole: (id: string, role: Role) => api.request<User>(`/users/${id}/role`, { method: 'PATCH', body: { role } }),
  createCategory: (name: string) => api.request<Category>('/categories', { method: 'POST', body: { name } }),
  renameCategory: (id: string, name: string) => api.request<Category>(`/categories/${id}`, { method: 'PUT', body: { name } }),
  removeCategory: (id: string) => api.request<void>(`/categories/${id}`, { method: 'DELETE' }),
};
