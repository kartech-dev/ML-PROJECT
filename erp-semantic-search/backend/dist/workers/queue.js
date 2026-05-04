"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.embeddingQueue = exports.syncQueue = void 0;
exports.enqueueEmbeddingJob = enqueueEmbeddingJob;
const bullmq_1 = require("bullmq");
const redis_1 = require("../config/redis");
const logger_1 = require("../utils/logger");
const redis_2 = require("../config/redis");
// ─── Sync Queue ───────────────────────────────────────────────────
// Triggers incremental ERP data synchronization
exports.syncQueue = new bullmq_1.Queue('sync', {
    connection: (0, redis_1.createBullMQConnection)(),
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 50,
        removeOnFail: 100,
    },
});
// ─── Embedding Queue ──────────────────────────────────────────────
// Processes individual document embedding jobs
exports.embeddingQueue = new bullmq_1.Queue('embedding', {
    connection: (0, redis_1.createBullMQConnection)(),
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 50,
    },
});
logger_1.logger.info('✅ BullMQ queues initialized');
async function enqueueEmbeddingJob(erpId) {
    if ((0, redis_2.isRedisAvailable)()) {
        await exports.embeddingQueue.add('embed-document', { erpId }, {
            attempts: 3,
            backoff: { type: 'exponential', delay: 2000 },
            removeOnComplete: 100,
            removeOnFail: 50,
        });
        return;
    }
    const { processBatch } = await Promise.resolve().then(() => __importStar(require('../services/embedding/batchProcessor')));
    await processBatch([erpId]);
}
//# sourceMappingURL=queue.js.map