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
  /** Un ciudadano no puede ser responsable: al bajar a ese rol se quitan sus asignaciones. */
  async updateRole(id: string, role: Role) {
    const [user] = await prisma.$transaction([
      prisma.user.update({ where: { id }, data: { role } }),
      ...(role === 'CITIZEN'
        ? [prisma.report.updateMany({ where: { assigneeId: id }, data: { assigneeId: null } })]
        : []),
    ]);
    return user;
  },
  create: (data: { name: string; email: string; passwordHash: string }) => prisma.user.create({ data }),
};
