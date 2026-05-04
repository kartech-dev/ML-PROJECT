"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncRateLimit = exports.searchRateLimit = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
exports.searchRateLimit = (0, express_rate_limit_1.default)({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute per IP
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests — please wait a moment' },
});
exports.syncRateLimit = (0, express_rate_limit_1.default)({
    windowMs: 60 * 1000,
    max: 5, // 5 manual sync triggers per minute
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many sync requests' },
});
//# sourceMappingURL=rateLimit.middleware.js.map