import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReportStatus, Role, UpdateReportDto } from '@cityfix/shared';
import { categoriesApi, geoApi, reportsApi, statsApi, usersApi, type MapFilters, type ReportFilters, type UserFilters } from '../api/endpoints';

export const keys = {
  reports: ['reports'] as const,
  reportList: (f: ReportFilters) => ['reports', 'list', f] as const,
  map: (f: MapFilters) => ['reports', 'map', f] as const,
  report: (id: string) => ['reports', 'detail', id] as const,
  history: (id: string) => ['reports', 'history', id] as const,
  assignments: (id: string) => ['reports', 'assignments', id] as const,
  comments: (id: string, page = 1) => ['reports', 'comments', id, page] as const,
  stats: ['reports', 'stats'] as const,
  categories: ['categories'] as const,
  users: ['users'] as const,
  userList: (f: UserFilters) => ['users', 'list', f] as const,
};

export const useReports = (filters: ReportFilters) =>
  useQuery({ queryKey: keys.reportList(filters), queryFn: () => reportsApi.list(filters), placeholderData: keepPreviousData });

export const useMapReports = (filters: MapFilters) =>
  useQuery({ queryKey: keys.map(filters), queryFn: () => reportsApi.map(filters), placeholderData: keepPreviousData });

export const useReport = (id: string) => useQuery({ queryKey: keys.report(id), queryFn: () => reportsApi.get(id) });
export const useHistory = (id: string, enabled = true) =>
  useQuery({ queryKey: keys.history(id), queryFn: () => reportsApi.history(id), enabled });
export const useAssignments = (id: string) =>
  useQuery({ queryKey: keys.assignments(id), queryFn: () => reportsApi.assignments(id) });
export const useComments = (id: string, page = 1) =>
  useQuery({
    queryKey: keys.comments(id, page),
    queryFn: () => reportsApi.comments(id, page),
    placeholderData: keepPreviousData,
  });
/** Límites fijos: se piden una sola vez, y solo cuando algún mapa los necesita. */
export const useMunicipalities = (enabled = true) =>
  useQuery({ queryKey: ['geo', 'municipalities'], queryFn: geoApi.municipalities, staleTime: Infinity, gcTime: Infinity, enabled });

export const useCategories = () =>
  useQuery({ queryKey: keys.categories, queryFn: categoriesApi.list, staleTime: 5 * 60_000 });

export const useStatusStats = () => useQuery({ queryKey: [...keys.stats, 'status'], queryFn: statsApi.byStatus });
export const useCategoryStats = () => useQuery({ queryKey: [...keys.stats, 'category'], queryFn: statsApi.byCategory });

export const useUsers = (filters: UserFilters) =>
  useQuery({ queryKey: keys.userList(filters), queryFn: () => usersApi.list(filters), placeholderData: keepPreviousData });

/** Personal al que se le puede asignar un reporte (operadores y admins). Solo lo pide un admin. */
export function useStaff(enabled: boolean) {
  return useQuery({
    queryKey: [...keys.users, 'staff'],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const [ops, admins] = await Promise.all([
        usersApi.list({ role: 'OPERATOR', limit: 100 }),
        usersApi.list({ role: 'ADMIN', limit: 100 }),
      ]);
      return [...ops.data, ...admins.data];
    },
  });
}

export function useAssign(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assigneeId: string | null) => reportsApi.assign(id, assigneeId),
    onSuccess: (report) => {
      qc.setQueryData(keys.report(id), report);
      void qc.invalidateQueries({ queryKey: keys.reports });
    },
  });
}

export function useUpdateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; role: Role }) => usersApi.updateRole(v.id, v.role),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.users });
      // Al bajar a ciudadano, el backend le quita sus asignaciones: cambian los reportes y las stats.
      void qc.invalidateQueries({ queryKey: keys.reports });
    },
  });
}

export function useChangeStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: ReportStatus) => reportsApi.changeStatus(id, status),
    onSuccess: (report) => {
      qc.setQueryData(keys.report(id), report);
      void qc.invalidateQueries({ queryKey: keys.reports });
    },
  });
}

export function useCreateReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: reportsApi.create,
    onSuccess: (report) => {
      qc.setQueryData(keys.report(report.id), report);
      void qc.invalidateQueries({ queryKey: keys.reports });
    },
  });
}

export function useUpdateReport(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateReportDto) => reportsApi.update(id, dto),
    onSuccess: (report) => {
      qc.setQueryData(keys.report(id), report);
      void qc.invalidateQueries({ queryKey: keys.reports });
    },
  });
}

export function useDeleteReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: reportsApi.remove,
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: keys.report(id) });
      void qc.invalidateQueries({ queryKey: keys.reports });
    },
  });
}

export function useAddComment(reportId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => reportsApi.addComment(reportId, content),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['reports', 'comments', reportId] });
      void qc.invalidateQueries({ queryKey: keys.report(reportId) });
      void qc.invalidateQueries({ queryKey: ['reports', 'list'] });
      void qc.invalidateQueries({ queryKey: ['reports', 'map'] });
    },
  });
}

export function useDeleteComment(reportId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: reportsApi.removeComment,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['reports', 'comments', reportId] });
      void qc.invalidateQueries({ queryKey: keys.report(reportId) });
      void qc.invalidateQueries({ queryKey: ['reports', 'list'] });
      void qc.invalidateQueries({ queryKey: ['reports', 'map'] });
    },
  });
}

export function useCategoryMutations() {
  const qc = useQueryClient();
  const onSuccess = () => {
    void qc.invalidateQueries({ queryKey: keys.categories });
    void qc.invalidateQueries({ queryKey: keys.stats });
  };
  return {
    create: useMutation({ mutationFn: categoriesApi.create, onSuccess }),
    update: useMutation({
      mutationFn: (v: { id: string; name: string }) => categoriesApi.update(v.id, v.name),
      onSuccess: () => {
        onSuccess();
        void qc.invalidateQueries({ queryKey: keys.reports });
      },
    }),
    remove: useMutation({ mutationFn: categoriesApi.remove, onSuccess }),
  };
}
