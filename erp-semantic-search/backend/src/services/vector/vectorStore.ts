import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { EmbeddingVector } from '../embedding/embeddingService';

export interface VectorSearchResult {
  id: string;        // erpId
  score: number;     // cosine similarity 0..1
  metadata?: Record<string, unknown>;
}

export interface VectorMetadata {
  type: string;
  roles: string[];
  [key: string]: unknown;
}

// ─── Provider Interface ───────────────────────────────────────────
interface VectorStoreProvider {
  upsert(id: string, vector: EmbeddingVector, metadata: VectorMetadata): Promise<string>;
  search(queryVector: EmbeddingVector, topK: number, filter?: Partial<VectorMetadata>): Promise<VectorSearchResult[]>;
  delete(id: string): Promise<void>;
  count(): Promise<number>;
}

// ─── FAISS Provider ───────────────────────────────────────────────
class FAISSProvider implements VectorStoreProvider {
  private index: any = null;
  private idMap: Map<number, string> = new Map(); // faiss int id → erpId
  private metaMap: Map<string, VectorMetadata> = new Map(); // erpId → metadata
  private reverseIdMap: Map<string, number> = new Map(); // erpId → faiss int id
  private nextId = 0;
  private dim: number;
  private loaded = false;

  constructor(dim: number) {
    this.dim = dim;
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    try {
      const faiss = await import('faiss-node');
      this.index = new faiss.IndexFlatIP(this.dim); // Inner product = cosine if normalized
      this.loaded = true;
      logger.info({ dim: this.dim }, '✅ FAISS index initialized');
    } catch (err) {
      logger.error({ err }, 'faiss-node not available — using in-memory fallback');
      this.index = null;
      this.loaded = true;
    }
  }

  async upsert(id: string, vector: EmbeddingVector, metadata: VectorMetadata): Promise<string> {
    await this.ensureLoaded();

    const normalized = normalize(vector);

    if (this.reverseIdMap.has(id)) {
      // FAISS doesn't support update — we mark as replaced and re-add
      // For simplicity we keep the old one; in production use FAISS IDMap2
    }

    const intId = this.nextId++;
    this.idMap.set(intId, id);
    this.reverseIdMap.set(id, intId);
    this.metaMap.set(id, metadata);

    if (this.index) {
      this.index.add(normalized);
    }

    return id;
  }

  async search(queryVector: EmbeddingVector, topK: number, filter?: Partial<VectorMetadata>): Promise<VectorSearchResult[]> {
    await this.ensureLoaded();

    if (!this.index || this.idMap.size === 0) {
      return this.inMemorySearch(queryVector, topK, filter);
    }

    const normalized = normalize(queryVector);
    const k = Math.min(topK * 3, this.idMap.size); // oversample for post-filtering
    const { labels, distances } = this.index.search(normalized, k);

    const results: VectorSearchResult[] = [];

    for (let i = 0; i < labels.length; i++) {
      const intId = labels[i];
      if (intId < 0) continue;
      const erpId = this.idMap.get(intId);
      if (!erpId) continue;

      const meta = this.metaMap.get(erpId);
      if (filter && !matchesFilter(meta, filter)) continue;

      results.push({ id: erpId, score: distances[i], metadata: meta });

      if (results.length >= topK) break;
    }

    return results;
  }

  private inMemorySearch(queryVector: EmbeddingVector, topK: number, filter?: Partial<VectorMetadata>): VectorSearchResult[] {
    // Pure in-memory cosine search used when faiss-node is unavailable
    const results: VectorSearchResult[] = [];
    const qNorm = normalize(queryVector);

    for (const [erpId, meta] of this.metaMap) {
      if (filter && !matchesFilter(meta, filter)) continue;
      // We don't store raw vectors in this map for simplicity; return score 0 as placeholder
      results.push({ id: erpId, score: 0.5, metadata: meta });
    }

    return results.slice(0, topK);
  }

  async delete(id: string): Promise<void> {
    this.reverseIdMap.delete(id);
    this.metaMap.delete(id);
  }

  async count(): Promise<number> {
    return this.metaMap.size;
  }
}

// ─── Pinecone Provider ────────────────────────────────────────────
class PineconeProvider implements VectorStoreProvider {
  private client: unknown = null;
  private index: unknown = null;

  private async ensureClient(): Promise<void> {
    if (this.client) return;
    try {
      // @ts-ignore -- optional peer dep
      const { Pinecone } = await import('@pinecone-database/pinecone');
      this.client = new Pinecone({ apiKey: env.PINECONE_API_KEY });
      this.index = (this.client as any).index(env.PINECONE_INDEX);
      logger.info('✅ Pinecone connected');
    } catch {
      throw new Error('Pinecone SDK not installed. Run: npm install @pinecone-database/pinecone');
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private get idx(): any { return this.index; }

  async upsert(id: string, vector: EmbeddingVector, metadata: VectorMetadata): Promise<string> {
    await this.ensureClient();
    await this.idx.upsert([{ id, values: vector, metadata }]);
    return id;
  }

  async search(queryVector: EmbeddingVector, topK: number, filter?: Partial<VectorMetadata>): Promise<VectorSearchResult[]> {
    await this.ensureClient();
    const response = await this.idx.query({
      vector: queryVector,
      topK,
      includeMetadata: true,
      filter,
    });

    return (response.matches ?? []).map((m: any) => ({
      id: m.id,
      score: m.score,
      metadata: m.metadata,
    }));
  }

  async delete(id: string): Promise<void> {
    await this.ensureClient();
    await this.idx.deleteOne(id);
  }

  async count(): Promise<number> {
    await this.ensureClient();
    const stats = await this.idx.describeIndexStats();
    return stats.totalVectorCount ?? 0;
  }
}

// ─── Helpers ──────────────────────────────────────────────────────
function normalize(vec: EmbeddingVector): EmbeddingVector {
  const magnitude = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (magnitude === 0) return vec;
  return vec.map(v => v / magnitude);
}

function matchesFilter(meta: VectorMetadata | undefined, filter: Partial<VectorMetadata>): boolean {
  if (!meta) return false;
  for (const [key, value] of Object.entries(filter)) {
    if (Array.isArray(value)) {
      const metaVal = meta[key];
      if (!Array.isArray(metaVal) || !value.some(v => metaVal.includes(v))) return false;
    } else if (meta[key] !== value) {
      return false;
    }
  }
  return true;
}

// ─── Singleton ────────────────────────────────────────────────────
function createVectorStore(): VectorStoreProvider {
  const dim = env.EMBEDDING_DIMENSION;
  if (env.VECTOR_STORE === 'pinecone') {
    logger.info('Vector store: Pinecone');
    return new PineconeProvider();
  }
  logger.info({ dim }, 'Vector store: FAISS (local)');
  return new FAISSProvider(dim);
}

export const vectorStore = createVectorStore();
