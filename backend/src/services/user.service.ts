import type { Prisma } from '@prisma/client';
import type { ListUsersQuery, UpdateRoleDto } from '@cityfix/shared';
import { AppError } from '../lib/AppError';
import { paginate } from '../lib/pagination';
import { refreshTokenRepo } from '../repositories/refreshToken.repo';
import { userRepo } from '../repositories/user.repo';
import { toUserDto } from './auth.service';

export const userService = {
  async list(q: ListUsersQuery) {
    const where: Prisma.UserWhereInput = {
      role: q.role,
      ...(q.q && {
        OR: [
          { name: { contains: q.q, mode: 'insensitive' } },
          { email: { contains: q.q, mode: 'insensitive' } },
        ],
      }),
    };
    const { rows, total } = await userRepo.list(where, (q.page - 1) * q.limit, q.limit);
    return paginate(rows.map(toUserDto), total, q.page, q.limit);
  },

  /** Cambia el rol y cierra sus sesiones: el nuevo rol aplica en su siguiente login
   *  (su access token actual sigue vigente hasta que expire, máx. ACCESS_TTL). */
  async updateRole(id: string, dto: UpdateRoleDto, actorId: string) {
    if (id === actorId) throw AppError.badRequest('No puedes cambiar tu propio rol');
    const user = await userRepo.findById(id);
    if (!user) throw AppError.notFound('Usuario no encontrado');
    if (user.role === dto.role) return toUserDto(user);
    const updated = await userRepo.updateRole(id, dto.role, actorId);
    await refreshTokenRepo.revokeAllForUser(id);
    return toUserDto(updated);
  },
};
