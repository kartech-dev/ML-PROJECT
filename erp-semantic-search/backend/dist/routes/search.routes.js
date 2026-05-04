"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const search_controller_1 = require("../controllers/search.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const rateLimit_middleware_1 = require("../middleware/rateLimit.middleware");
const asyncWrapper_1 = require("../utils/asyncWrapper");
const router = (0, express_1.Router)();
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
router.get('/', rateLimit_middleware_1.searchRateLimit, auth_middleware_1.authMiddleware, (0, asyncWrapper_1.asyncWrapper)(search_controller_1.searchController));
exports.default = router;
//# sourceMappingURL=search.routes.js.map