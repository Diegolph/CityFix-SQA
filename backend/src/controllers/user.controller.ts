import { asyncHandler } from '../lib/asyncHandler';
import { userService } from '../services/user.service';
import { listUsersSchema } from '@cityfix/shared';

export const userController = {
  list: asyncHandler(async (req, res) => res.json(await userService.list(listUsersSchema.parse(req.query)))),
  updateRole: asyncHandler(async (req, res) =>
    res.json(await userService.updateRole(req.params.id, req.body, req.user!.id))),
};
