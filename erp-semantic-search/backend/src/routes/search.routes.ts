import { Router } from 'express';
import { searchController } from '../controllers/search.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { searchRateLimit } from '../middleware/rateLimit.middleware';
import { asyncWrapper } from '../utils/asyncWrapper';

const router = Router();

/**
 * GET /api/search?q=overdue invoices&type=invoice&page=1&pageSize=10&sort=relevance
 *
 * Query params:
 *   q        - natural language query (required)
 *   type     - filter: invoice | customer | order (optional)
 *   page     - pagination page number (default 1)
 *   pageSize - results per page (default 10, max 50)
 *   sort     - relevance | date | amount (default relevance)
 */
router.get('/', searchRateLimit, authMiddleware, asyncWrapper(searchController));

export default router;
