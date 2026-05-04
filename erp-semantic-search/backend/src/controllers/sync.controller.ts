import { Request, Response } from 'express';
import { syncQueue } from '../workers/queue';
import { SyncStateModel } from '../models/SyncState.model';
import { SearchDocumentModel } from '../models/Document.model';
import { vectorStore } from '../services/vector/vectorStore';
import { isRedisAvailable } from '../config/redis';
import { runIncrementalSync } from '../services/erp/syncJob';
import { logger } from '../utils/logger';

export async function triggerSync(req: Request, res: Response): Promise<void> {
  if (!isRedisAvailable()) {
    void runIncrementalSync().catch((err) => {
      logger.error({ err }, 'Inline sync failed');
    });

    res.status(202).json({
      message: 'Sync started inline (Redis unavailable)',
      jobId: null,
    });
    return;
  }

  const job = await syncQueue.add(
    'manual-sync',
    {
      triggeredBy: req.user?.name ?? 'system',
      fullSync: req.body?.fullSync === true,
    },
    { priority: 1 },
  );

  res.status(202).json({
    message: 'Sync job queued',
    jobId: job.id,
  });
}

export async function getSyncStatus(_req: Request, res: Response): Promise<void> {
  const syncStates = await SyncStateModel.find().lean();
  const docCounts = await SearchDocumentModel.aggregate([
    { $group: { _id: '$type', count: { $sum: 1 }, pending: { $sum: { $cond: [{ $eq: ['$embeddingStatus', 'pending'] }, 1, 0] } }, indexed: { $sum: { $cond: [{ $eq: ['$embeddingStatus', 'indexed'] }, 1, 0] } } } },
  ]);

  const vectorCount = await vectorStore.count();
  const queue = isRedisAvailable()
    ? await Promise.all([
        syncQueue.getWaitingCount(),
        syncQueue.getActiveCount(),
        syncQueue.getFailedCount(),
      ]).then(([waiting, active, failed]) => ({ waiting, active, failed }))
    : { waiting: 0, active: 0, failed: 0 };

  res.json({
    syncStates,
    documentCounts: docCounts,
    vectorCount,
    queue,
  });
}
