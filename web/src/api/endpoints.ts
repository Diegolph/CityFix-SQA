import type {
  AssignmentHistoryDto, AuthResponse, CategoryDto, CommentDto, ListReportsQuery, MunicipalitiesDto, ListUsersQuery, Paginated, ReportDto,
  RegisterDto, ReportsByCategoryDto, ReportsByStatusDto, ReportStatus, Role, StatusHistoryDto, UpdateReportDto, UserDto,
} from '@cityfix/shared';
import { request } from './client';
import { tokenStorage } from './tokenStorage';

export type ReportFilters = Partial<ListReportsQuery>;
export type MapFilters = Pick<ReportFilters, 'status' | 'categoryId' | 'authorId' | 'assigneeId' | 'q'>;
export type UserFilters = Partial<ListUsersQuery>;

export const authApi = {
  async login(email: string, password: string) {
    const res = await request<AuthResponse>('/auth/login', { method: 'POST', body: { email, password }, auth: false });
    tokenStorage.set(res);
    return res.user;
  },
  async register(dto: RegisterDto) {
    const res = await request<AuthResponse>('/auth/register', { method: 'POST', body: dto, auth: false });
    tokenStorage.set(res);
    return res.user;
  },
  me: () => request<UserDto>('/auth/me'),
  async logout() {
    const refreshToken = tokenStorage.getRefresh();
    tokenStorage.clear();
    if (refreshToken) {
      await request<void>('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }).catch(() => undefined);
    }
  },
};

export const reportsApi = {
  list: (filters: ReportFilters) => request<Paginated<ReportDto>>('/reports', { query: filters }),
  map: (filters: MapFilters) => request<ReportDto[]>('/reports/map', { query: filters }),
  get: (id: string) => request<ReportDto>(`/reports/${id}`),
  history: (id: string) => request<StatusHistoryDto[]>(`/reports/${id}/history`),
  assignments: (id: string) => request<AssignmentHistoryDto[]>(`/reports/${id}/assignments`),
  changeStatus: (id: string, status: ReportStatus) =>
    request<ReportDto>(`/reports/${id}/status`, { method: 'PATCH', body: { status } }),
  assign: (id: string, assigneeId: string | null) =>
    request<ReportDto>(`/reports/${id}/assignee`, { method: 'PATCH', body: { assigneeId } }),
  remove: (id: string) => request<void>(`/reports/${id}`, { method: 'DELETE' }),
  /** multipart/form-data: title, description, categoryId, latitude?, longitude?, image? */
  create: (form: FormData) => request<ReportDto>('/reports', { method: 'POST', body: form }),
  update: (id: string, dto: UpdateReportDto) => request<ReportDto>(`/reports/${id}`, { method: 'PUT', body: dto }),
  comments: (id: string, page: number) =>
    request<Paginated<CommentDto>>(`/reports/${id}/comments`, { query: { page, limit: 50 } }),
  addComment: (id: string, content: string) =>
    request<CommentDto>(`/reports/${id}/comments`, { method: 'POST', body: { content } }),
  removeComment: (commentId: string) => request<void>(`/comments/${commentId}`, { method: 'DELETE' }),
};

export const geoApi = {
  municipalities: () => request<MunicipalitiesDto>('/geo/municipalities', { auth: false }),
};

export const categoriesApi = {
  list: () => request<CategoryDto[]>('/categories'),
  create: (name: string) => request<CategoryDto>('/categories', { method: 'POST', body: { name } }),
  update: (id: string, name: string) => request<CategoryDto>(`/categories/${id}`, { method: 'PUT', body: { name } }),
  remove: (id: string) => request<void>(`/categories/${id}`, { method: 'DELETE' }),
};

export const usersApi = {
  list: (filters: UserFilters) => request<Paginated<UserDto>>('/users', { query: filters }),
  updateRole: (id: string, role: Role) => request<UserDto>(`/users/${id}/role`, { method: 'PATCH', body: { role } }),
};

export const statsApi = {
  byStatus: () => request<ReportsByStatusDto>('/stats/reports-by-status'),
  byCategory: () => request<ReportsByCategoryDto[]>('/stats/reports-by-category'),
};
