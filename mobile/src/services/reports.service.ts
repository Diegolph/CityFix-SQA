import { cached } from '../offline/cache';
import type { Category, Comment, MapReport, Paginated, Report, StatusHistory } from '../types';
import { api } from './api';

export const reportsService = {
  mine: (userId: string, page = 1) =>
    cached(`mine:${userId}:${page}`, () => api.request<Paginated<Report>>(`/reports?authorId=${userId}&page=${page}&limit=20`)),
  map: () => cached('map', () => api.request<MapReport[]>('/reports/map')),
  categories: () => cached('categories', () => api.request<Category[]>('/categories')),
  detail: (id: string) =>
    cached(`report:${id}`, async () => {
      const [report, history, comments] = await Promise.all([
        api.request<Report>(`/reports/${id}`),
        api.request<StatusHistory[]>(`/reports/${id}/history`),
        api.request<Paginated<Comment>>(`/reports/${id}/comments?limit=100`),
      ]);
      return { report, history, comments: comments.data };
    }),
  comment: (id: string, content: string) =>
    api.request<Comment>(`/reports/${id}/comments`, { method: 'POST', body: { content } }),
};
