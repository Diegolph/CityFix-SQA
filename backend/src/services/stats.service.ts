import type { ReportStatus, ReportsByCategoryDto, ReportsByStatusDto } from '@cityfix/shared';
import { statsRepo } from '../repositories/stats.repo';

export const statsService = {
  async reportsByStatus(): Promise<ReportsByStatusDto> {
    const { groups, unassigned } = await statsRepo.countByStatus();
    const byStatus: Record<ReportStatus, number> = { OPEN: 0, ASSIGNED: 0, IN_PROGRESS: 0, RESOLVED: 0, REJECTED: 0 };
    for (const g of groups) byStatus[g.status] = g._count._all;
    return { total: Object.values(byStatus).reduce((a, b) => a + b, 0), unassigned, byStatus };
  },

  async reportsByCategory(): Promise<ReportsByCategoryDto[]> {
    const cats = await statsRepo.categoriesWithCount();
    return cats.map((c) => ({ id: c.id, name: c.name, count: c._count.reports }));
  },
};
