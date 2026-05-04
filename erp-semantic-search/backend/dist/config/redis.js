"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redis = void 0;
exports.isRedisAvailable = isRedisAvailable;
exports.createBullMQConnection = createBullMQConnection;
exports.connectRedis = connectRedis;
exports.disconnectRedis = disconnectRedis;
const ioredis_1 = __importDefault(require("ioredis"));
const env_1 = require("./env");
const logger_1 = require("../utils/logger");
const redisOptions = {
    host: env_1.env.REDIS_HOST,
    port: env_1.env.REDIS_PORT,
    maxRetriesPerRequest: null, // Required for BullMQ
    enableReadyCheck: false,
    lazyConnect: true,
    ...(env_1.env.REDIS_PASSWORD ? { password: env_1.env.REDIS_PASSWORD } : {}),
};
let redisAvailable = false;
// Main Redis client (for caching)
exports.redis = new ioredis_1.default(redisOptions);
function isRedisAvailable() {
    return redisAvailable;
}
// Separate client for BullMQ (BullMQ requires its own connection)
function createBullMQConnection() {
    return new ioredis_1.default(redisOptions);
}
exports.redis.on('connect', () => {
    redisAvailable = true;
    logger_1.logger.info('âœ… Redis connected');
});
exports.redis.on('close', () => {
    redisAvailable = false;
    logger_1.logger.warn('Redis connection closed');
});
exports.redis.on('error', (err) => logger_1.logger.error({ err }, 'Redis error'));
exports.redis.on('reconnecting', () => logger_1.logger.warn('Redis reconnecting...'));
async function connectRedis() {
    try {
        await exports.redis.connect();
        redisAvailable = true;
        return true;
    }
    catch (err) {
        redisAvailable = false;
        if (env_1.env.NODE_ENV === 'production') {
            logger_1.logger.error({ err }, 'âŒ Redis connection failed');
            process.exit(1);
        }
        logger_1.logger.warn({ err }, 'Redis unavailable â€” continuing without cache and queue workers');
        return false;
    }
}
async function disconnectRedis() {
    if (!redisAvailable) {
        return;
    }
    await exports.redis.quit();
    logger_1.logger.info('Redis disconnected gracefully');
}
//# sourceMappingURL=redis.js.map