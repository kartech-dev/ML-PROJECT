"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startSyncWorker = startSyncWorker;
const bullmq_1 = require("bullmq");
const redis_1 = require("../config/redis");
const syncJob_1 = require("../services/erp/syncJob");
const cacheService_1 = require("../services/cache/cacheService");
const logger_1 = require("../utils/logger");
function startSyncWorker() {
    const worker = new bullmq_1.Worker('sync', async (job) => {
        logger_1.logger.info({ jobId: job.id, triggeredBy: job.data.triggeredBy }, '🔄 Sync job started');
        const result = await (0, syncJob_1.runIncrementalSync)();
        // Invalidate all cached search results after sync
        await cacheService_1.cacheService.invalidatePattern('search:*');
        logger_1.logger.info({ jobId: job.id, result }, '✅ Sync job complete');
        return result;
    }, {
        connection: (0, redis_1.createBullMQConnection)(),
        concurrency: 1, // Only one sync at a time
    });
    worker.on('failed', (job, err) => {
        logger_1.logger.error({ jobId: job?.id, err }, 'Sync job failed');
    });
    worker.on('completed', (job) => {
        logger_1.logger.info({ jobId: job.id }, 'Sync job completed');
    });
    logger_1.logger.info('✅ Sync worker started');
    return worker;
}
//# sourceMappingURL=syncWorker.js.map