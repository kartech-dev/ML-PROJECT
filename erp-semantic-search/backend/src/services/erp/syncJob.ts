import { erpClient } from './erpClient';
import { normalizeAll, SearchDocument } from './normalizer';
import { SearchDocumentModel } from '../../models/Document.model';
import { SyncStateModel } from '../../models/SyncState.model';
import { enqueueEmbeddingJob } from '../../workers/queue';
import { logger } from '../../utils/logger';
import { EntityType } from '../../models/Document.model';

const ENTITY_TYPES: EntityType[] = ['invoice', 'customer', 'order'];

export async function runIncrementalSync(): Promise<{
  processed: number;
  skipped: number;
  errors: number;
}> {
  logger.info('🔄 Starting incremental sync...');
  let processed = 0;
  let skipped = 0;
  let errors = 0;

  for (const entityType of ENTITY_TYPES) {
    try {
      // Get or create sync state for this entity type
      let syncState = await SyncStateModel.findOne({ entityType });
      if (!syncState) {
        syncState = await SyncStateModel.create({ entityType });
      }

      if (syncState.status === 'running') {
        logger.warn({ entityType }, 'Sync already running, skipping');
        continue;
      }

      await SyncStateModel.updateOne({ entityType }, { status: 'running' });

      const modifiedAfter = syncState.lastModifiedSince;
      logger.info({ entityType, modifiedAfter }, 'Fetching records from ERP');

      // Fetch records
      let rawInvoices = entityType === 'invoice' ? await erpClient.getInvoices(modifiedAfter) : [];
      let rawCustomers = entityType === 'customer' ? await erpClient.getCustomers(modifiedAfter) : [];
      let rawOrders = entityType === 'order' ? await erpClient.getSalesOrders(modifiedAfter) : [];

      const docs: SearchDocument[] = normalizeAll(rawInvoices, rawCustomers, rawOrders);

      logger.info({ entityType, count: docs.length }, 'Normalised documents');

      const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

      for (const doc of docs) {
        try {
          // Check if document already exists with same checksum
          const existing = await SearchDocumentModel.findOne({ erpId: doc.erpId });

          if (existing && existing.checksum === doc.checksum) {
            skipped++;
            continue; // No change — skip embedding
          }

          // Upsert the document
          await SearchDocumentModel.findOneAndUpdate(
            { erpId: doc.erpId },
            {
              ...doc,
              embeddingStatus: 'pending',
            },
            { upsert: true, new: true },
          );

          // Queue embedding when Redis is available, otherwise process inline.
          await enqueueEmbeddingJob(doc.erpId);

          processed++;
        } catch (docErr) {
          errors++;
          logger.error({ err: docErr, erpId: doc.erpId }, 'Failed to process document');
        }
      }

      await SyncStateModel.updateOne(
        { entityType },
        {
          status: 'idle',
          lastSyncedAt: new Date(),
          lastModifiedSince: now,
          lastError: undefined,
          $inc: { totalSynced: processed },
        },
      );

      logger.info({ entityType, processed, skipped }, '✅ Sync complete');
    } catch (err) {
      errors++;
      const errMsg = err instanceof Error ? err.message : String(err);
      await SyncStateModel.updateOne(
        { entityType },
        { status: 'failed', lastError: errMsg },
      );
      logger.error({ err, entityType }, 'Sync failed for entity type');
    }
  }

  return { processed, skipped, errors };
}
