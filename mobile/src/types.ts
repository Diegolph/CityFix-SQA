// Contratos de la API (reflejan los DTOs de shared/; el móvil no es workspace y no los importa).
export type Role = 'CITIZEN' | 'OPERATOR' | 'ADMIN';
export type ReportStatus = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED';

export interface User { id: string; name: string; email: string; role: Role; createdAt: string }
export interface Category { id: string; name: string }
export interface Report {
  id: string; title: string; description: string; imageUrl: string | null;
  latitude: number | null; longitude: number | null; status: ReportStatus;
  category: Category; author: { id: string; name: string };
  assignee: { id: string; name: string } | null;
  commentsCount: number; createdAt: string; updatedAt: string;
}
export type MapReport = Report & { latitude: number; longitude: number };
export interface Comment { id: string; content: string; author: { id: string; name: string }; createdAt: string }
export interface StatusHistory { id: string; from: ReportStatus | null; to: ReportStatus; createdAt: string }
export interface Paginated<T> { data: T[]; meta: { page: number; limit: number; total: number; totalPages: number } }
