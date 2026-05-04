import { Worker, Job } from 'bullmq';
import { createBullMQConnection } from '../config/redis';
import { processBatch } from '../services/embedding/batchProcessor';
import { logger } from '../utils/logger';
import { EmbeddingJobPayload } from './queue';

export function startEmbeddingWorker(): Worker {
  const worker = new Worker<EmbeddingJobPayload>(
    'embedding',
    async (job: Job<EmbeddingJobPayload>) => {
      logger.debug({ jobId: job.id, erpId: job.data.erpId }, '🧠 Embedding job started');
      await processBatch([job.data.erpId]);
      logger.debug({ jobId: job.id, erpId: job.data.erpId }, '✅ Embedding job done');
    },
    {
      connection: createBullMQConnection(),
      concurrency: 5, // Process 5 embedding jobs in parallel
    },
  );

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, erpId: job?.data?.erpId, err }, 'Embedding job failed');
  });

  logger.info('✅ Embedding worker started (concurrency=5)');
  return worker;
}
