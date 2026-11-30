import { prisma } from '../lib/prisma';

export const statsRepo = {
  /** Conteo por estado y reportes sin responsable, leídos en la misma transacción. */
  countByStatus: () =>
    prisma.$transaction(async (tx) => ({
      groups: await tx.report.groupBy({ by: ['status'], _count: { _all: true } }),
      unassigned: await tx.report.count({ where: { assigneeId: null } }),
    })),
  categoriesWithCount: () =>
    prisma.category.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, _count: { select: { reports: true } } },
    }),
};
