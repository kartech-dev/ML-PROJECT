import { Queue } from 'bullmq';
import { createBullMQConnection } from '../config/redis';
import { logger } from '../utils/logger';
import { isRedisAvailable } from '../config/redis';

// ─── Sync Queue ───────────────────────────────────────────────────
// Triggers incremental ERP data synchronization
export const syncQueue = new Queue('sync', {
  connection: createBullMQConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: 50,
    removeOnFail: 100,
  },
});

// ─── Embedding Queue ──────────────────────────────────────────────
// Processes individual document embedding jobs
export const embeddingQueue = new Queue('embedding', {
  connection: createBullMQConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

logger.info('✅ BullMQ queues initialized');

// ─── Typed Job Payloads ───────────────────────────────────────────
export interface SyncJobPayload {
  triggeredBy?: string;
  fullSync?: boolean;
}

export interface EmbeddingJobPayload {
  erpId: string;
}

export async function enqueueEmbeddingJob(erpId: string): Promise<void> {
  if (isRedisAvailable()) {
    await embeddingQueue.add(
      'embed-document',
      { erpId },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    );
    return;
  }

  const { processBatch } = await import('../services/embedding/batchProcessor');
  await processBatch([erpId]);
}
