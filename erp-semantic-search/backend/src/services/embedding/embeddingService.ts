import { env } from '../../config/env';
import { logger } from '../../utils/logger';

export type EmbeddingVector = number[];

// ─── Provider Interface ───────────────────────────────────────────
interface EmbeddingProvider {
  embed(texts: string[]): Promise<EmbeddingVector[]>;
  readonly dimension: number;
}

// ─── OpenAI Provider ─────────────────────────────────────────────
class OpenAIProvider implements EmbeddingProvider {
  readonly dimension = 1536;
  private openai: any; // lazy-loaded

  async embed(texts: string[]): Promise<EmbeddingVector[]> {
    if (!this.openai) {
      const { OpenAI } = await import('openai');
      this.openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });
    }

    const response = await this.openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: texts,
    });

    return response.data.map((item: any) => item.embedding as EmbeddingVector);
  }
}

// ─── Local (Xenova/Transformers) Provider ────────────────────────
class LocalProvider implements EmbeddingProvider {
  readonly dimension = 384;
  private pipe: any = null;

  async embed(texts: string[]): Promise<EmbeddingVector[]> {
    if (!this.pipe) {
      logger.info('Loading local embedding model (first run may take 30-60s)...');
      const { pipeline, mean_pooling } = await import('@xenova/transformers');
      this.pipe = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
        quantized: true,
      });
      logger.info('✅ Local embedding model loaded');
    }

    const results: EmbeddingVector[] = [];

    for (const text of texts) {
      const output = await this.pipe(text, { pooling: 'mean', normalize: true });
      results.push(Array.from(output.data) as EmbeddingVector);
    }

    return results;
  }
}

// ─── Embedding Service (singleton) ───────────────────────────────
class EmbeddingService {
  private provider: EmbeddingProvider;

  constructor() {
    if (env.EMBEDDING_PROVIDER === 'openai') {
      logger.info('Embedding provider: OpenAI ada-002');
      this.provider = new OpenAIProvider();
    } else {
      logger.info('Embedding provider: Local MiniLM (free)');
      this.provider = new LocalProvider();
    }
  }

  get dimension(): number {
    return this.provider.dimension;
  }

  async embed(texts: string[]): Promise<EmbeddingVector[]> {
    const start = Date.now();
    const vectors = await this.provider.embed(texts);
    logger.debug({ count: texts.length, ms: Date.now() - start }, 'Embeddings generated');
    return vectors;
  }

  async embedOne(text: string): Promise<EmbeddingVector> {
    const [vec] = await this.embed([text]);
    return vec;
  }
}

export const embeddingService = new EmbeddingService();
