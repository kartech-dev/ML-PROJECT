import { Document, Model } from 'mongoose';
import { EntityType } from './Document.model';
export interface ISyncState {
    entityType: EntityType;
    lastSyncedAt: Date;
    lastModifiedSince: string;
    totalSynced: number;
    lastError?: string;
    status: 'idle' | 'running' | 'failed';
}
export interface ISyncStateDoc extends ISyncState, Document {
}
export declare const SyncStateModel: Model<ISyncStateDoc>;
//# sourceMappingURL=SyncState.model.d.ts.map