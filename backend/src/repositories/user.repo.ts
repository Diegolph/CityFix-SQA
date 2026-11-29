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
  updateRole: (id: string, role: Role) => prisma.user.update({ where: { id }, data: { role } }),
  create: (data: { name: string; email: string; passwordHash: string }) => prisma.user.create({ data }),
};
