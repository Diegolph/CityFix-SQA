import { asyncHandler } from '../lib/asyncHandler';
import { statsService } from '../services/stats.service';

export const statsController = {
  byStatus: asyncHandler(async (_req, res) => res.json(await statsService.reportsByStatus())),
  byCategory: asyncHandler(async (_req, res) => res.json(await statsService.reportsByCategory())),
};
