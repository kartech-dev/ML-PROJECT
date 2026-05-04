import { EmbeddingVector } from '../embedding/embeddingService';
export interface VectorSearchResult {
    id: string;
    score: number;
    metadata?: Record<string, unknown>;
}
export interface VectorMetadata {
    type: string;
    roles: string[];
    [key: string]: unknown;
}
interface VectorStoreProvider {
    upsert(id: string, vector: EmbeddingVector, metadata: VectorMetadata): Promise<string>;
    search(queryVector: EmbeddingVector, topK: number, filter?: Partial<VectorMetadata>): Promise<VectorSearchResult[]>;
    delete(id: string): Promise<void>;
    count(): Promise<number>;
}
export declare const vectorStore: VectorStoreProvider;
export {};
//# sourceMappingURL=vectorStore.d.ts.map