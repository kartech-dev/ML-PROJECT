import 'dotenv/config';
import cron from 'node-cron';
import { createApp } from './app';
import { connectMongo, disconnectMongo } from './config/mongo';
import { connectRedis, disconnectRedis } from './config/redis';
import { startSyncWorker } from './workers/syncWorker';
import { startEmbeddingWorker } from './workers/embeddingWorker';
import { syncQueue } from './workers/queue';
import { env } from './config/env';
import { logger } from './utils/logger';
import { runIncrementalSync } from './services/erp/syncJob';
import { ensureMongoIndexes } from './config/indexes';

async function bootstrap(): Promise<void> {
  logger.info(`ðŸš€ Starting ERP Semantic Search (${env.NODE_ENV})...`);
  logger.info(`   Mock mode: ${env.ERPNEXT_MOCK_MODE}`);
  logger.info(`   Embedding: ${env.EMBEDDING_PROVIDER}`);
  logger.info(`   Vector store: ${env.VECTOR_STORE}`);

  // â”€â”€ Connections â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  await connectMongo();
  await ensureMongoIndexes();
  const redisEnabled = await connectRedis();

  // â”€â”€ Express Server â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`âœ… API listening on http://localhost:${env.PORT}`);
    if (redisEnabled) {
      logger.info(`   Bull Board: http://localhost:${env.PORT}/admin/queues`);
    } else {
      logger.info('   Running without Redis-backed cache and queue workers');
    }
  });

  // â”€â”€ BullMQ Workers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const syncWorker = redisEnabled ? startSyncWorker() : null;
  const embeddingWorker = redisEnabled ? startEmbeddingWorker() : null;

  // â”€â”€ Scheduled Sync â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  cron.schedule(env.SYNC_CRON, async () => {
    logger.info('â° Scheduled sync triggered');

    if (redisEnabled) {
      await syncQueue.add('scheduled-sync', { triggeredBy: 'cron' });
      return;
    }

    await runIncrementalSync();
  });

  // â”€â”€ Initial Sync on Startup â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (redisEnabled) {
    await syncQueue.add('startup-sync', { triggeredBy: 'startup' });
    logger.info('ðŸ“¥ Initial sync queued');
  } else {
    void runIncrementalSync().catch((err) => {
      logger.error({ err }, 'Initial inline sync failed');
    });
    logger.info('ðŸ“¥ Initial sync started inline');
  }

  // â”€â”€ Graceful Shutdown â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Shutting down gracefully...');
    server.close(async () => {
      if (syncWorker) {
        await syncWorker.close();
      }
      if (embeddingWorker) {
        await embeddingWorker.close();
      }
      await disconnectMongo();
      await disconnectRedis();
      logger.info('âœ… Shutdown complete');
      process.exit(0);
    });

    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('uncaughtException', (err) => {
    logger.error({ err }, 'Uncaught exception');
    void shutdown('uncaughtException');
  });
  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'Unhandled rejection');
    void shutdown('unhandledRejection');
  });
}

bootstrap().catch((err) => {
  console.error('Fatal bootstrap error:', err);
  process.exit(1);
});
