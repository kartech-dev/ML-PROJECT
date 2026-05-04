"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthCheck = healthCheck;
const mongoose_1 = __importDefault(require("mongoose"));
const redis_1 = require("../config/redis");
const env_1 = require("../config/env");
const redis_2 = require("../config/redis");
async function healthCheck(_req, res) {
    const mongoStatus = mongoose_1.default.connection.readyState === 1 ? 'ok' : 'error';
    let redisStatus = (0, redis_2.isRedisAvailable)() ? 'ok' : 'disabled';
    if ((0, redis_2.isRedisAvailable)()) {
        try {
            await redis_1.redis.ping();
        }
        catch {
            redisStatus = 'error';
        }
    }
    const healthy = mongoStatus === 'ok';
    const status = healthy && redisStatus === 'ok'
        ? 'healthy'
        : healthy
            ? 'degraded'
            : 'unhealthy';
    res.status(healthy ? 200 : 503).json({
        status,
        version: '1.0.0',
        environment: env_1.env.NODE_ENV,
        mockMode: env_1.env.ERPNEXT_MOCK_MODE,
        embeddingProvider: env_1.env.EMBEDDING_PROVIDER,
        vectorStore: env_1.env.VECTOR_STORE,
        services: {
            mongodb: mongoStatus,
            redis: redisStatus,
        },
        timestamp: new Date().toISOString(),
    });
}
//# sourceMappingURL=health.controller.js.map