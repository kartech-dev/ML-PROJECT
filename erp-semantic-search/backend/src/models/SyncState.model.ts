import { Schema, model, Document, Model } from 'mongoose';
import { EntityType } from './Document.model';

export interface ISyncState {
  entityType: EntityType;
  lastSyncedAt: Date;
  lastModifiedSince: string; // ISO timestamp sent to ERP API
  totalSynced: number;
  lastError?: string;
  status: 'idle' | 'running' | 'failed';
}

export interface ISyncStateDoc extends ISyncState, Document {}

const SyncStateSchema = new Schema<ISyncStateDoc>(
  {
    entityType: {
      type: String,
      enum: ['invoice', 'customer', 'order'],
      required: true,
      unique: true,
    },
    lastSyncedAt: { type: Date, default: new Date(0) },
    lastModifiedSince: { type: String, default: '1970-01-01 00:00:00' },
    totalSynced: { type: Number, default: 0 },
    lastError: { type: String },
    status: {
      type: String,
      enum: ['idle', 'running', 'failed'],
      default: 'idle',
    },
  },
  {
    timestamps: true,
    collection: 'sync_states',
  },
);

export const SyncStateModel: Model<ISyncStateDoc> =
  model<ISyncStateDoc>('SyncState', SyncStateSchema);
