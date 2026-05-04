"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const zod_1 = require("zod");
const dotenv_1 = __importDefault(require("dotenv"));
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
for (const envPath of [
    (0, node_path_1.resolve)(process.cwd(), '.env'),
    (0, node_path_1.resolve)(process.cwd(), '..', '.env'),
]) {
    if ((0, node_fs_1.existsSync)(envPath)) {
        dotenv_1.default.config({ path: envPath, override: false });
    }
}
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(['development', 'production', 'test']).default('development'),
    PORT: zod_1.z.coerce.number().default(4000),
    // ERPNext
    ERPNEXT_URL: zod_1.z.string().url().default('http://localhost:8000'),
    ERPNEXT_API_KEY: zod_1.z.string().default(''),
    ERPNEXT_API_SECRET: zod_1.z.string().default(''),
    ERPNEXT_MOCK_MODE: zod_1.z.string().transform(v => v === 'true').default('true'),
    // MongoDB
    MONGO_URI: zod_1.z.string().default('mongodb://admin:secret@localhost:27017/erp_search?authSource=admin'),
    // Redis
    REDIS_HOST: zod_1.z.string().default('localhost'),
    REDIS_PORT: zod_1.z.coerce.number().default(6379),
    REDIS_PASSWORD: zod_1.z.string().default(''),
    REDIS_CACHE_TTL: zod_1.z.coerce.number().default(300),
    REDIS_SESSION_TTL: zod_1.z.coerce.number().default(300),
    // Embeddings
    EMBEDDING_PROVIDER: zod_1.z.enum(['openai', 'local']).default('local'),
    OPENAI_API_KEY: zod_1.z.string().default(''),
    EMBEDDING_DIMENSION: zod_1.z.coerce.number().default(384),
    // Vector Store
    VECTOR_STORE: zod_1.z.enum(['faiss', 'pinecone']).default('faiss'),
    FAISS_INDEX_PATH: zod_1.z.string().default('./data/index.faiss'),
    PINECONE_API_KEY: zod_1.z.string().default(''),
    PINECONE_INDEX: zod_1.z.string().default('erp-search'),
    PINECONE_ENVIRONMENT: zod_1.z.string().default('us-east-1-aws'),
    // Sync
    SYNC_CRON: zod_1.z.string().default('0 */15 * * * *'),
    EMBEDDING_BATCH_SIZE: zod_1.z.coerce.number().default(50),
    // JWT
    JWT_SECRET: zod_1.z.string().default('change-me-in-production'),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error('❌ Invalid environment variables:\n', parsed.error.format());
    process.exit(1);
}
exports.env = parsed.data;
//# sourceMappingURL=env.js.map