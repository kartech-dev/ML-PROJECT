"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startEmbeddingWorker = startEmbeddingWorker;
const bullmq_1 = require("bullmq");
const redis_1 = require("../config/redis");
const batchProcessor_1 = require("../services/embedding/batchProcessor");
const logger_1 = require("../utils/logger");
function startEmbeddingWorker() {
    const worker = new bullmq_1.Worker('embedding', async (job) => {
        logger_1.logger.debug({ jobId: job.id, erpId: job.data.erpId }, '🧠 Embedding job started');
        await (0, batchProcessor_1.processBatch)([job.data.erpId]);
        logger_1.logger.debug({ jobId: job.id, erpId: job.data.erpId }, '✅ Embedding job done');
    }, {
        connection: (0, redis_1.createBullMQConnection)(),
        concurrency: 5, // Process 5 embedding jobs in parallel
    });
    worker.on('failed', (job, err) => {
        logger_1.logger.error({ jobId: job?.id, erpId: job?.data?.erpId, err }, 'Embedding job failed');
    });
    logger_1.logger.info('✅ Embedding worker started (concurrency=5)');
    return worker;
}
//# sourceMappingURL=embeddingWorker.js.map