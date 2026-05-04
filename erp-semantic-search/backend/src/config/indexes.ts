import { SearchDocumentModel } from '../models/Document.model';
import { SyncStateModel } from '../models/SyncState.model';
import { CachedUserModel } from '../models/User.model';
import { logger } from '../utils/logger';

export async function ensureMongoIndexes(): Promise<void> {
  try {
    await Promise.all([
      SearchDocumentModel.createIndexes(),
      SyncStateModel.createIndexes(),
      CachedUserModel.createIndexes(),
    ]);
    logger.info('MongoDB indexes ready');
  } catch (err) {
    logger.warn({ err }, 'MongoDB index initialisation failed');
  }
}
