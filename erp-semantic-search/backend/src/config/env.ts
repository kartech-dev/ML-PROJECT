import { z } from 'zod';
import dotenv from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

for (const envPath of [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), '..', '.env'),
]) {
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),

  // ERPNext
  ERPNEXT_URL: z.string().url().default('http://localhost:8000'),
  ERPNEXT_API_KEY: z.string().default(''),
  ERPNEXT_API_SECRET: z.string().default(''),
  ERPNEXT_MOCK_MODE: z.string().transform(v => v === 'true').default('true'),

  // MongoDB
  MONGO_URI: z.string().default('mongodb://admin:secret@localhost:27017/erp_search?authSource=admin'),

  // Redis
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().default(''),
  REDIS_CACHE_TTL: z.coerce.number().default(300),
  REDIS_SESSION_TTL: z.coerce.number().default(300),

  // Embeddings
  EMBEDDING_PROVIDER: z.enum(['openai', 'local']).default('local'),
  OPENAI_API_KEY: z.string().default(''),
  EMBEDDING_DIMENSION: z.coerce.number().default(384),

  // Vector Store
  VECTOR_STORE: z.enum(['faiss', 'pinecone']).default('faiss'),
  FAISS_INDEX_PATH: z.string().default('./data/index.faiss'),
  PINECONE_API_KEY: z.string().default(''),
  PINECONE_INDEX: z.string().default('erp-search'),
  PINECONE_ENVIRONMENT: z.string().default('us-east-1-aws'),

  // Sync
  SYNC_CRON: z.string().default('0 */15 * * * *'),
  EMBEDDING_BATCH_SIZE: z.coerce.number().default(50),

  // JWT
  JWT_SECRET: z.string().default('change-me-in-production'),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:\n', parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;
