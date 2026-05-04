"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const health_controller_1 = require("../controllers/health.controller");
const asyncWrapper_1 = require("../utils/asyncWrapper");
const router = (0, express_1.Router)();
router.get('/', (0, asyncWrapper_1.asyncWrapper)(health_controller_1.healthCheck));
exports.default = router;
//# sourceMappingURL=health.routes.js.map