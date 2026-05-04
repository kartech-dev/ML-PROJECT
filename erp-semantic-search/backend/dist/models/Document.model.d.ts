import { Document, Model } from 'mongoose';
export type EntityType = 'invoice' | 'customer' | 'order';
export interface ISearchDocument {
    erpId: string;
    type: EntityType;
    title: string;
    text: string;
    metadata: Record<string, unknown>;
    roles: string[];
    checksum: string;
    vectorId: string;
    embeddingStatus: 'pending' | 'indexed' | 'failed';
    createdAt: Date;
    updatedAt: Date;
}
export interface ISearchDocumentDoc extends ISearchDocument, Document {
}
export declare const SearchDocumentModel: Model<ISearchDocumentDoc>;
//# sourceMappingURL=Document.model.d.ts.map