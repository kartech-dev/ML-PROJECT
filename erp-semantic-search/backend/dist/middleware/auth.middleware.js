"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = authMiddleware;
const crypto_1 = require("crypto");
const erpClient_1 = require("../services/erp/erpClient");
const redis_1 = require("../config/redis");
const env_1 = require("../config/env");
const logger_1 = require("../utils/logger");
function hashToken(token) {
    return (0, crypto_1.createHash)('sha256').update(token).digest('hex');
}
async function authMiddleware(req, res, next) {
    const authHeader = req.headers['authorization'];
    // ── Allow unauthenticated health check ───────────────────────
    if (req.path === '/api/health') {
        return next();
    }
    if (!authHeader) {
        res.status(401).json({ error: 'Missing Authorization header' });
        return;
    }
    // Expected: "token api_key:api_secret"
    const match = authHeader.match(/^token\s+(.+):(.+)$/i);
    if (!match) {
        res.status(401).json({ error: 'Invalid Authorization format. Use: token api_key:api_secret' });
        return;
    }
    const [, apiKey, apiSecret] = match;
    const tokenHash = hashToken(`${apiKey}:${apiSecret}`);
    const cacheKey = `session:${tokenHash}`;
    // ── Check Redis cache first ──────────────────────────────────
    try {
        const cached = await redis_1.redis.get(cacheKey);
        if (cached) {
            req.user = JSON.parse(cached);
            return next();
        }
    }
    catch {
        // Redis failure is non-fatal; fall through to ERP validation
    }
    // ── Validate against ERPNext ─────────────────────────────────
    const erpUser = await erpClient_1.erpClient.validateToken(apiKey, apiSecret);
    if (!erpUser) {
        res.status(401).json({ error: 'Invalid ERP credentials' });
        return;
    }
    const user = {
        name: erpUser.user,
        roles: erpUser.roles,
    };
    // ── Cache in Redis ───────────────────────────────────────────
    try {
        await redis_1.redis.setex(cacheKey, env_1.env.REDIS_SESSION_TTL, JSON.stringify(user));
    }
    catch {
        // Non-fatal
    }
    logger_1.logger.debug({ user: user.name, roles: user.roles }, 'User authenticated');
    req.user = user;
    next();
}
//# sourceMappingURL=auth.middleware.js.map