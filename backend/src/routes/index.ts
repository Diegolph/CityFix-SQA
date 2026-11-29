import { Router } from 'express';
import { authRouter } from './auth.routes';
import { categoryRouter } from './category.routes';
import { commentRouter, reportRouter } from './report.routes';
import { statsRouter } from './stats.routes';
import { userRouter } from './user.routes';

export const apiRouter = Router();
apiRouter.get('/health', (_req, res) => res.json({ status: 'ok' }));
apiRouter.use('/auth', authRouter);
apiRouter.use('/categories', categoryRouter);
apiRouter.use('/reports', reportRouter);
apiRouter.use('/comments', commentRouter);
apiRouter.use('/stats', statsRouter);
apiRouter.use('/users', userRouter);
