import { SearchDocumentModel, ISearchDocumentDoc } from '../../models/Document.model';
import { embeddingService } from './embeddingService';
import { logger } from '../../utils/logger';
import { env } from '../../config/env';

export async function processBatch(erpIds: string[]): Promise<void> {
  const docs = await SearchDocumentModel.find({
    erpId: { $in: erpIds },
    embeddingStatus: 'pending',
  });

  if (docs.length === 0) return;

  // Batch into chunks respecting API rate limits
  const BATCH_SIZE = env.EMBEDDING_BATCH_SIZE;
  const batches: ISearchDocumentDoc[][] = [];
  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    batches.push(docs.slice(i, i + BATCH_SIZE));
  }

  for (const batch of batches) {
    const texts = batch.map(d => d.text);

    try {
      const vectors = await embeddingService.embed(texts);

      // Import vectorStore lazily to avoid circular deps at module init
      const { vectorStore } = await import('../vector/vectorStore');

      for (let i = 0; i < batch.length; i++) {
        const doc = batch[i];
        const vector = vectors[i];

        // Upsert into vector store
        const vectorId = await vectorStore.upsert(doc.erpId, vector, {
          type: doc.type,
          roles: doc.roles,
        });

        // Update MongoDB record
        await SearchDocumentModel.updateOne(
          { erpId: doc.erpId },
          { embeddingStatus: 'indexed', vectorId },
        );
      }

      logger.info({ batchSize: batch.length }, '✅ Batch embedded and indexed');
    } catch (err) {
      logger.error({ err, erpIds: batch.map(d => d.erpId) }, 'Batch embedding failed');

      // Mark all as failed
      await SearchDocumentModel.updateMany(
        { erpId: { $in: batch.map(d => d.erpId) } },
        { embeddingStatus: 'failed' },
      );
      throw err;
    }
  }
}
