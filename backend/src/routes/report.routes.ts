import { Router } from 'express';
import {
  assignReportSchema, createCommentSchema, createReportSchema, idParamSchema, listReportsSchema, mapReportsSchema, paginationSchema,
  updateReportSchema, updateStatusSchema,
} from '@cityfix/shared';
import { reportController as c } from '../controllers/report.controller';
import { authenticate, requireRole } from '../middlewares/authenticate';
import { uploadImage } from '../middlewares/upload';
import { validate } from '../middlewares/validate';

export const reportRouter = Router();
const id = validate(idParamSchema, 'params');

reportRouter.get('/', authenticate, validate(listReportsSchema, 'query'), c.list);
reportRouter.get('/map', authenticate, validate(mapReportsSchema, 'query'), c.map);
reportRouter.post('/', authenticate, requireRole('CITIZEN'), ...uploadImage, validate(createReportSchema), c.create);
reportRouter.get('/:id', authenticate, id, c.get);
reportRouter.put('/:id', authenticate, id, validate(updateReportSchema), c.update);
reportRouter.patch('/:id/status', authenticate, requireRole('ADMIN', 'OPERATOR'), id, validate(updateStatusSchema), c.changeStatus);
reportRouter.patch('/:id/assignee', authenticate, requireRole('ADMIN'), id, validate(assignReportSchema), c.assign);
reportRouter.delete('/:id', authenticate, id, c.remove);
reportRouter.get('/:id/history', authenticate, id, c.history);
reportRouter.get('/:id/assignments', authenticate, requireRole('ADMIN', 'OPERATOR'), id, c.assignments);
reportRouter.get('/:id/comments', authenticate, id, validate(paginationSchema, 'query'), c.listComments);
reportRouter.post('/:id/comments', authenticate, id, validate(createCommentSchema), c.createComment);

export const commentRouter = Router();
commentRouter.delete('/:id', authenticate, id, c.removeComment);
