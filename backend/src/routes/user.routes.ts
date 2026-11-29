import { Router } from 'express';
import { idParamSchema, listUsersSchema, updateRoleSchema } from '@cityfix/shared';
import { userController as c } from '../controllers/user.controller';
import { authenticate, requireRole } from '../middlewares/authenticate';
import { validate } from '../middlewares/validate';

export const userRouter = Router();
userRouter.use(authenticate, requireRole('ADMIN'));
userRouter.get('/', validate(listUsersSchema, 'query'), c.list);
userRouter.patch('/:id/role', validate(idParamSchema, 'params'), validate(updateRoleSchema), c.updateRole);
