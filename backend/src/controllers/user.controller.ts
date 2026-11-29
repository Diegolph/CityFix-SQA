import { asyncHandler } from '../lib/asyncHandler';
import { userService } from '../services/user.service';
import type { ListUsersQuery } from '@cityfix/shared';

export const userController = {
  list: asyncHandler(async (req, res) => res.json(await userService.list(req.query as unknown as ListUsersQuery))),
  updateRole: asyncHandler(async (req, res) =>
    res.json(await userService.updateRole(req.params.id, req.body, req.user!.id))),
};
