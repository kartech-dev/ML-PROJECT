"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sync_controller_1 = require("../controllers/sync.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const rbac_middleware_1 = require("../middleware/rbac.middleware");
const rateLimit_middleware_1 = require("../middleware/rateLimit.middleware");
const asyncWrapper_1 = require("../utils/asyncWrapper");
const router = (0, express_1.Router)();
// GET /api/sync/status — any authenticated user can view sync status
router.get('/status', auth_middleware_1.authMiddleware, (0, asyncWrapper_1.asyncWrapper)(sync_controller_1.getSyncStatus));
// POST /api/sync/trigger — admin only
router.post('/trigger', rateLimit_middleware_1.syncRateLimit, auth_middleware_1.authMiddleware, rbac_middleware_1.requireAdmin, (0, asyncWrapper_1.asyncWrapper)(sync_controller_1.triggerSync));
exports.default = router;
//# sourceMappingURL=sync.routes.js.map