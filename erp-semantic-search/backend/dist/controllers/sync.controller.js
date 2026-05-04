"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.triggerSync = triggerSync;
exports.getSyncStatus = getSyncStatus;
const queue_1 = require("../workers/queue");
const SyncState_model_1 = require("../models/SyncState.model");
const Document_model_1 = require("../models/Document.model");
const vectorStore_1 = require("../services/vector/vectorStore");
const redis_1 = require("../config/redis");
const syncJob_1 = require("../services/erp/syncJob");
const logger_1 = require("../utils/logger");
async function triggerSync(req, res) {
    if (!(0, redis_1.isRedisAvailable)()) {
        void (0, syncJob_1.runIncrementalSync)().catch((err) => {
            logger_1.logger.error({ err }, 'Inline sync failed');
        });
        res.status(202).json({
            message: 'Sync started inline (Redis unavailable)',
            jobId: null,
        });
        return;
    }
    const job = await queue_1.syncQueue.add('manual-sync', {
        triggeredBy: req.user?.name ?? 'system',
        fullSync: req.body?.fullSync === true,
    }, { priority: 1 });
    res.status(202).json({
        message: 'Sync job queued',
        jobId: job.id,
    });
}
async function getSyncStatus(_req, res) {
    const syncStates = await SyncState_model_1.SyncStateModel.find().lean();
    const docCounts = await Document_model_1.SearchDocumentModel.aggregate([
        { $group: { _id: '$type', count: { $sum: 1 }, pending: { $sum: { $cond: [{ $eq: ['$embeddingStatus', 'pending'] }, 1, 0] } }, indexed: { $sum: { $cond: [{ $eq: ['$embeddingStatus', 'indexed'] }, 1, 0] } } } },
    ]);
    const vectorCount = await vectorStore_1.vectorStore.count();
    const queue = (0, redis_1.isRedisAvailable)()
        ? await Promise.all([
            queue_1.syncQueue.getWaitingCount(),
            queue_1.syncQueue.getActiveCount(),
            queue_1.syncQueue.getFailedCount(),
        ]).then(([waiting, active, failed]) => ({ waiting, active, failed }))
        : { waiting: 0, active: 0, failed: 0 };
    res.json({
        syncStates,
        documentCounts: docCounts,
        vectorCount,
        queue,
    });
}
//# sourceMappingURL=sync.controller.js.map