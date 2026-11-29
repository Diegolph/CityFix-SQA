import { z } from 'zod';
import { ROLES } from './auth';
import { paginationSchema } from './common';

export const listUsersSchema = paginationSchema.extend({
  role: z.enum(ROLES).optional(),
  q: z.string().trim().min(1).max(100).optional(),
});
export type ListUsersQuery = z.infer<typeof listUsersSchema>;

export const updateRoleSchema = z.object({ role: z.enum(ROLES) });
export type UpdateRoleDto = z.infer<typeof updateRoleSchema>;
