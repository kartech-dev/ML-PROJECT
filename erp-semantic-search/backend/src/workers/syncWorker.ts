import { Worker, Job } from 'bullmq';
import { createBullMQConnection } from '../config/redis';
import { runIncrementalSync } from '../services/erp/syncJob';
import { cacheService } from '../services/cache/cacheService';
import { logger } from '../utils/logger';
import { SyncJobPayload } from './queue';

export function startSyncWorker(): Worker {
  const worker = new Worker<SyncJobPayload>(
    'sync',
    async (job: Job<SyncJobPayload>) => {
      logger.info({ jobId: job.id, triggeredBy: job.data.triggeredBy }, '🔄 Sync job started');

      const result = await runIncrementalSync();

      // Invalidate all cached search results after sync
      await cacheService.invalidatePattern('search:*');

      logger.info({ jobId: job.id, result }, '✅ Sync job complete');
      return result;
    },
    {
      connection: createBullMQConnection(),
      concurrency: 1, // Only one sync at a time
    },
  );

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'Sync job failed');
  });

  worker.on('completed', (job) => {
    logger.info({ jobId: job.id }, 'Sync job completed');
  });

  logger.info('✅ Sync worker started');
  return worker;
}
