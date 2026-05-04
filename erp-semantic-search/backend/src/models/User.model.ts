import { Schema, model, Document, Model } from 'mongoose';

export interface ICachedUser {
  erpName: string;       // Frappe user ID (email)
  fullName: string;
  roles: string[];
  token: string;         // hashed API token (sha256)
  expiresAt: Date;
}

export interface ICachedUserDoc extends ICachedUser, Document {}

const CachedUserSchema = new Schema<ICachedUserDoc>(
  {
    erpName: { type: String, required: true, unique: true },
    fullName: { type: String, default: '' },
    roles: { type: [String], default: [] },
    token: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  {
    timestamps: true,
    collection: 'cached_users',
  },
);

// Auto-expire using MongoDB TTL index
CachedUserSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const CachedUserModel: Model<ICachedUserDoc> =
  model<ICachedUserDoc>('CachedUser', CachedUserSchema);
