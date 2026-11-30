import type { Prisma, ReportStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';

export const reportInclude = {
  category: { select: { id: true, name: true } },
  author: { select: { id: true, name: true } },
  assignee: { select: { id: true, name: true } },
  _count: { select: { comments: true } },
} satisfies Prisma.ReportInclude;

export type ReportRow = Prisma.ReportGetPayload<{ include: typeof reportInclude }>;

export const reportRepo = {
  async list(where: Prisma.ReportWhereInput, orderBy: Prisma.ReportOrderByWithRelationInput | Prisma.ReportOrderByWithRelationInput[], skip: number, take: number) {
    const [rows, total] = await prisma.$transaction([
      prisma.report.findMany({ where, orderBy, skip, take, include: reportInclude }),
      prisma.report.count({ where }),
    ]);
    return { rows, total };
  },
  findByClientId: (authorId: string, clientId: string) =>
    prisma.report.findUnique({ where: { authorId_clientId: { authorId, clientId } }, include: reportInclude }),
  findById: (id: string) => prisma.report.findUnique({ where: { id }, include: reportInclude }),
  create: (data: Prisma.ReportUncheckedCreateInput) =>
    prisma.report.create({
      data: { ...data, history: { create: { changedBy: data.authorId, from: null, to: 'OPEN' } } },
      include: reportInclude,
    }),
  update: (id: string, data: Prisma.ReportUncheckedUpdateInput) =>
    prisma.report.update({ where: { id }, data, include: reportInclude }),
  changeStatus: (id: string, from: ReportStatus, to: ReportStatus, changedBy: string) =>
    prisma.report.update({
      where: { id },
      data: { status: to, history: { create: { changedBy, from, to } } },
      include: reportInclude,
    }),
  /** Cambia el responsable y, en la misma transacción, el estado: OPEN pasa a ASSIGNED y viceversa. */
  assign: (id: string, toId: string | null, changedById: string) =>
    prisma.$transaction(async (tx) => {
      const { status, assigneeId: fromId } = await tx.report.findUniqueOrThrow({ where: { id } });
      const next: ReportStatus =
        status === 'OPEN' && toId ? 'ASSIGNED' : status === 'ASSIGNED' && !toId ? 'OPEN' : status;
      return tx.report.update({
        where: { id },
        data: {
          assigneeId: toId,
          status: next,
          assignments: { create: { fromId, toId, changedById, reason: 'MANUAL' } },
          ...(next !== status && { history: { create: { changedBy: changedById, from: status, to: next } } }),
        },
        include: reportInclude,
      });
    }),
  assignments: (reportId: string) =>
    prisma.assignmentHistory.findMany({
      where: { reportId },
      orderBy: { createdAt: 'asc' },
      include: {
        from: { select: { id: true, name: true } },
        to: { select: { id: true, name: true } },
        changedBy: { select: { id: true, name: true } },
      },
    }),
  delete: (id: string) => prisma.report.delete({ where: { id } }),
  history: (reportId: string) =>
    prisma.statusHistory.findMany({
      where: { reportId },
      orderBy: { createdAt: 'asc' },
      include: { user: { select: { id: true, name: true } } },
    }),
};
