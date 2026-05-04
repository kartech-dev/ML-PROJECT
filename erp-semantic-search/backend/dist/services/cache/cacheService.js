"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheService = void 0;
const redis_1 = require("../../config/redis");
const env_1 = require("../../config/env");
const logger_1 = require("../../utils/logger");
const PREFIX = 'erp-search:';
exports.cacheService = {
    async get(key) {
        try {
            const raw = await redis_1.redis.get(PREFIX + key);
            if (!raw)
                return null;
            return JSON.parse(raw);
        }
        catch (err) {
            logger_1.logger.warn({ err, key }, 'Cache get error');
            return null;
        }
    },
    async set(key, value, ttlSeconds = env_1.env.REDIS_CACHE_TTL) {
        try {
            await redis_1.redis.setex(PREFIX + key, ttlSeconds, JSON.stringify(value));
        }
        catch (err) {
            logger_1.logger.warn({ err, key }, 'Cache set error');
        }
    },
    async del(key) {
        try {
            await redis_1.redis.del(PREFIX + key);
        }
        catch (err) {
            logger_1.logger.warn({ err, key }, 'Cache del error');
        }
    },
    async invalidatePattern(pattern) {
        try {
            const keys = await redis_1.redis.keys(PREFIX + pattern);
            if (keys.length > 0)
                await redis_1.redis.del(...keys);
        }
        catch (err) {
            logger_1.logger.warn({ err, pattern }, 'Cache invalidate error');
        }
    },
    buildSearchKey(query, type, roles, page) {
        const roleHash = roles.sort().join(',');
        return `search:${query}:${type ?? 'all'}:${roleHash}:p${page}`;
    },
};
//# sourceMappingURL=cacheService.js.map