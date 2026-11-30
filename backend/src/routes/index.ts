import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { geoRouter } from './geo.routes';
import { authRouter } from './auth.routes';
import { categoryRouter } from './category.routes';
import { commentRouter, reportRouter } from './report.routes';
import { statsRouter } from './stats.routes';
import { userRouter } from './user.routes';

export const apiRouter = Router();
apiRouter.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'error', message: 'Database unavailable' });
  }
});
apiRouter.use('/auth', authRouter);
apiRouter.use('/categories', categoryRouter);
apiRouter.use('/reports', reportRouter);
apiRouter.use('/comments', commentRouter);
apiRouter.use('/stats', statsRouter);
apiRouter.use('/users', userRouter);
apiRouter.use('/geo', geoRouter);
