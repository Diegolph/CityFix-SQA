import { REPORT_STATUSES, type ReportStatus, type ReportsByCategoryDto, type ReportsByStatusDto } from '@cityfix/shared';
import { prisma } from '../lib/prisma';

export const statsService = {
  async reportsByStatus(): Promise<ReportsByStatusDto> {
    const [groups, unassigned] = await prisma.$transaction([
      prisma.report.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
      prisma.report.count({ where: { assigneeId: null } }),
    ]);
    const byStatus = Object.fromEntries(REPORT_STATUSES.map((s) => [s, 0])) as Record<ReportStatus, number>;
    for (const g of groups) byStatus[g.status] = (g._count as { _all: number })._all;
    return { total: Object.values(byStatus).reduce((a, b) => a + b, 0), unassigned, byStatus };
  },

  async reportsByCategory(): Promise<ReportsByCategoryDto[]> {
    const cats = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, _count: { select: { reports: true } } },
    });
    return cats.map((c) => ({ id: c.id, name: c.name, count: c._count.reports }));
  },
};
