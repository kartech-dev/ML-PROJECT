import { Schema, model, Document, Model } from 'mongoose';

// ─── Shared Types ────────────────────────────────────────────────
export type EntityType = 'invoice' | 'customer' | 'order';

export interface ISearchDocument {
  erpId: string;           // ERP primary key (e.g. "INV-2024-00001")
  type: EntityType;
  title: string;           // human-readable label
  text: string;            // concatenated searchable prose
  metadata: Record<string, unknown>;
  roles: string[];         // ERP roles that can view this document
  checksum: string;        // SHA-256(text) — used for incremental indexing
  vectorId: string;        // FAISS/Pinecone internal ID
  embeddingStatus: 'pending' | 'indexed' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}

export interface ISearchDocumentDoc extends ISearchDocument, Document {}

const SearchDocumentSchema = new Schema<ISearchDocumentDoc>(
  {
    erpId: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['invoice', 'customer', 'order'], required: true, index: true },
    title: { type: String, required: true },
    text: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    roles: { type: [String], default: [], index: true },
    checksum: { type: String, required: true },
    vectorId: { type: String, default: '' },
    embeddingStatus: {
      type: String,
      enum: ['pending', 'indexed', 'failed'],
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'search_documents',
  },
);

// Full-text search index for the keyword leg of hybrid search
SearchDocumentSchema.index({ title: 'text', text: 'text' }, { weights: { title: 3, text: 1 } });

// Compound index for role-filtered type queries
SearchDocumentSchema.index({ type: 1, roles: 1, updatedAt: -1 });

export const SearchDocumentModel: Model<ISearchDocumentDoc> =
  model<ISearchDocumentDoc>('SearchDocument', SearchDocumentSchema);
