import { Router } from 'express';
import { triggerSync, getSyncStatus } from '../controllers/sync.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/rbac.middleware';
import { syncRateLimit } from '../middleware/rateLimit.middleware';
import { asyncWrapper } from '../utils/asyncWrapper';

const router = Router();

// GET /api/sync/status — any authenticated user can view sync status
router.get('/status', authMiddleware, asyncWrapper(getSyncStatus));

// POST /api/sync/trigger — admin only
router.post('/trigger', syncRateLimit, authMiddleware, requireAdmin, asyncWrapper(triggerSync));

export default router;
