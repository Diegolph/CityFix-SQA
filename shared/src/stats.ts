import type { ReportStatus } from './report';

export interface ReportsByStatusDto {
  total: number;
  unassigned: number;
  byStatus: Record<ReportStatus, number>;
}

export interface ReportsByCategoryDto {
  id: string;
  name: string;
  count: number;
}
