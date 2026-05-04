"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runIncrementalSync = runIncrementalSync;
const erpClient_1 = require("./erpClient");
const normalizer_1 = require("./normalizer");
const Document_model_1 = require("../../models/Document.model");
const SyncState_model_1 = require("../../models/SyncState.model");
const queue_1 = require("../../workers/queue");
const logger_1 = require("../../utils/logger");
const ENTITY_TYPES = ['invoice', 'customer', 'order'];
async function runIncrementalSync() {
    logger_1.logger.info('🔄 Starting incremental sync...');
    let processed = 0;
    let skipped = 0;
    let errors = 0;
    for (const entityType of ENTITY_TYPES) {
        try {
            // Get or create sync state for this entity type
            let syncState = await SyncState_model_1.SyncStateModel.findOne({ entityType });
            if (!syncState) {
                syncState = await SyncState_model_1.SyncStateModel.create({ entityType });
            }
            if (syncState.status === 'running') {
                logger_1.logger.warn({ entityType }, 'Sync already running, skipping');
                continue;
            }
            await SyncState_model_1.SyncStateModel.updateOne({ entityType }, { status: 'running' });
            const modifiedAfter = syncState.lastModifiedSince;
            logger_1.logger.info({ entityType, modifiedAfter }, 'Fetching records from ERP');
            // Fetch records
            let rawInvoices = entityType === 'invoice' ? await erpClient_1.erpClient.getInvoices(modifiedAfter) : [];
            let rawCustomers = entityType === 'customer' ? await erpClient_1.erpClient.getCustomers(modifiedAfter) : [];
            let rawOrders = entityType === 'order' ? await erpClient_1.erpClient.getSalesOrders(modifiedAfter) : [];
            const docs = (0, normalizer_1.normalizeAll)(rawInvoices, rawCustomers, rawOrders);
            logger_1.logger.info({ entityType, count: docs.length }, 'Normalised documents');
            const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
            for (const doc of docs) {
                try {
                    // Check if document already exists with same checksum
                    const existing = await Document_model_1.SearchDocumentModel.findOne({ erpId: doc.erpId });
                    if (existing && existing.checksum === doc.checksum) {
                        skipped++;
                        continue; // No change — skip embedding
                    }
                    // Upsert the document
                    await Document_model_1.SearchDocumentModel.findOneAndUpdate({ erpId: doc.erpId }, {
                        ...doc,
                        embeddingStatus: 'pending',
                    }, { upsert: true, new: true });
                    // Queue embedding when Redis is available, otherwise process inline.
                    await (0, queue_1.enqueueEmbeddingJob)(doc.erpId);
                    processed++;
                }
                catch (docErr) {
                    errors++;
                    logger_1.logger.error({ err: docErr, erpId: doc.erpId }, 'Failed to process document');
                }
            }
            await SyncState_model_1.SyncStateModel.updateOne({ entityType }, {
                status: 'idle',
                lastSyncedAt: new Date(),
                lastModifiedSince: now,
                lastError: undefined,
                $inc: { totalSynced: processed },
            });
            logger_1.logger.info({ entityType, processed, skipped }, '✅ Sync complete');
        }
        catch (err) {
            errors++;
            const errMsg = err instanceof Error ? err.message : String(err);
            await SyncState_model_1.SyncStateModel.updateOne({ entityType }, { status: 'failed', lastError: errMsg });
            logger_1.logger.error({ err, entityType }, 'Sync failed for entity type');
        }
    }
    return { processed, skipped, errors };
}
//# sourceMappingURL=syncJob.js.map