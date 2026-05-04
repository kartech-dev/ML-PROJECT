"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const node_cron_1 = __importDefault(require("node-cron"));
const app_1 = require("./app");
const mongo_1 = require("./config/mongo");
const redis_1 = require("./config/redis");
const syncWorker_1 = require("./workers/syncWorker");
const embeddingWorker_1 = require("./workers/embeddingWorker");
const queue_1 = require("./workers/queue");
const env_1 = require("./config/env");
const logger_1 = require("./utils/logger");
const syncJob_1 = require("./services/erp/syncJob");
const indexes_1 = require("./config/indexes");
async function bootstrap() {
    logger_1.logger.info(`ðŸš€ Starting ERP Semantic Search (${env_1.env.NODE_ENV})...`);
    logger_1.logger.info(`   Mock mode: ${env_1.env.ERPNEXT_MOCK_MODE}`);
    logger_1.logger.info(`   Embedding: ${env_1.env.EMBEDDING_PROVIDER}`);
    logger_1.logger.info(`   Vector store: ${env_1.env.VECTOR_STORE}`);
    // â”€â”€ Connections â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    await (0, mongo_1.connectMongo)();
    await (0, indexes_1.ensureMongoIndexes)();
    const redisEnabled = await (0, redis_1.connectRedis)();
    // â”€â”€ Express Server â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const app = (0, app_1.createApp)();
    const server = app.listen(env_1.env.PORT, () => {
        logger_1.logger.info(`âœ… API listening on http://localhost:${env_1.env.PORT}`);
        if (redisEnabled) {
            logger_1.logger.info(`   Bull Board: http://localhost:${env_1.env.PORT}/admin/queues`);
        }
        else {
            logger_1.logger.info('   Running without Redis-backed cache and queue workers');
        }
    });
    // â”€â”€ BullMQ Workers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const syncWorker = redisEnabled ? (0, syncWorker_1.startSyncWorker)() : null;
    const embeddingWorker = redisEnabled ? (0, embeddingWorker_1.startEmbeddingWorker)() : null;
    // â”€â”€ Scheduled Sync â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    node_cron_1.default.schedule(env_1.env.SYNC_CRON, async () => {
        logger_1.logger.info('â° Scheduled sync triggered');
        if (redisEnabled) {
            await queue_1.syncQueue.add('scheduled-sync', { triggeredBy: 'cron' });
            return;
        }
        await (0, syncJob_1.runIncrementalSync)();
    });
    // â”€â”€ Initial Sync on Startup â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    if (redisEnabled) {
        await queue_1.syncQueue.add('startup-sync', { triggeredBy: 'startup' });
        logger_1.logger.info('ðŸ“¥ Initial sync queued');
    }
    else {
        void (0, syncJob_1.runIncrementalSync)().catch((err) => {
            logger_1.logger.error({ err }, 'Initial inline sync failed');
        });
        logger_1.logger.info('ðŸ“¥ Initial sync started inline');
    }
    // â”€â”€ Graceful Shutdown â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const shutdown = async (signal) => {
        logger_1.logger.info({ signal }, 'Shutting down gracefully...');
        server.close(async () => {
            if (syncWorker) {
                await syncWorker.close();
            }
            if (embeddingWorker) {
                await embeddingWorker.close();
            }
            await (0, mongo_1.disconnectMongo)();
            await (0, redis_1.disconnectRedis)();
            logger_1.logger.info('âœ… Shutdown complete');
            process.exit(0);
        });
        setTimeout(() => {
            logger_1.logger.error('Forced shutdown after timeout');
            process.exit(1);
        }, 10_000);
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('uncaughtException', (err) => {
        logger_1.logger.error({ err }, 'Uncaught exception');
        void shutdown('uncaughtException');
    });
    process.on('unhandledRejection', (reason) => {
        logger_1.logger.error({ reason }, 'Unhandled rejection');
        void shutdown('unhandledRejection');
    });
}
bootstrap().catch((err) => {
    console.error('Fatal bootstrap error:', err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map