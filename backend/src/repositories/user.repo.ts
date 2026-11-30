import type { Prisma, Role } from '@prisma/client';
import { prisma } from '../lib/prisma';

export const userRepo = {
  findByEmail: (email: string) => prisma.user.findUnique({ where: { email } }),
  findById: (id: string) => prisma.user.findUnique({ where: { id } }),
  async list(where: Prisma.UserWhereInput, skip: number, take: number) {
    const [rows, total] = await prisma.$transaction([
      prisma.user.findMany({ where, orderBy: [{ role: 'desc' }, { name: 'asc' }], skip, take }),
      prisma.user.count({ where }),
    ]);
    return { rows, total };
  },
  /** Un ciudadano no puede ser responsable: al bajar a ese rol se quitan sus asignaciones
   *  y cada una queda en el historial (motivo ROLE_CHANGE, hecha por quien cambió el rol).
   *  Los reportes que estaban ASSIGNED vuelven a OPEN, también con historial. */
  updateRole: (id: string, role: Role, changedById: string) =>
    prisma.$transaction(async (tx) => {
      const user = await tx.user.update({ where: { id }, data: { role } });
      if (role === 'CITIZEN') {
        const reports = await tx.report.findMany({ where: { assigneeId: id }, select: { id: true, status: true } });
        if (reports.length) {
          await tx.assignmentHistory.createMany({
            data: reports.map((r) => ({ reportId: r.id, fromId: id, toId: null, changedById, reason: 'ROLE_CHANGE' as const })),
          });
          await tx.report.updateMany({ where: { id: { in: reports.map((r) => r.id) } }, data: { assigneeId: null } });
          const reopened = reports.filter((r) => r.status === 'ASSIGNED').map((r) => r.id);
          await tx.report.updateMany({ where: { id: { in: reopened } }, data: { status: 'OPEN' } });
          await tx.statusHistory.createMany({
            data: reopened.map((reportId) => ({ reportId, changedBy: changedById, from: 'ASSIGNED' as const, to: 'OPEN' as const })),
          });
        }
      }
      await tx.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
      return user;
    }),
  create: (data: { name: string; email: string; passwordHash: string }) => prisma.user.create({ data }),
};
