import { Router } from 'express';
import { statsController as c } from '../controllers/stats.controller';
import { authenticate, requireRole } from '../middlewares/authenticate';

export const statsRouter = Router();
statsRouter.use(authenticate, requireRole('ADMIN', 'OPERATOR'));
statsRouter.get('/reports-by-status', c.byStatus);
statsRouter.get('/reports-by-category', c.byCategory);
