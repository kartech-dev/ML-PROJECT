"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.embeddingService = void 0;
const env_1 = require("../../config/env");
const logger_1 = require("../../utils/logger");
// ─── OpenAI Provider ─────────────────────────────────────────────
class OpenAIProvider {
    dimension = 1536;
    openai; // lazy-loaded
    async embed(texts) {
        if (!this.openai) {
            const { OpenAI } = await Promise.resolve().then(() => __importStar(require('openai')));
            this.openai = new OpenAI({ apiKey: env_1.env.OPENAI_API_KEY });
        }
        const response = await this.openai.embeddings.create({
            model: 'text-embedding-ada-002',
            input: texts,
        });
        return response.data.map((item) => item.embedding);
    }
}
// ─── Local (Xenova/Transformers) Provider ────────────────────────
class LocalProvider {
    dimension = 384;
    pipe = null;
    async embed(texts) {
        if (!this.pipe) {
            logger_1.logger.info('Loading local embedding model (first run may take 30-60s)...');
            const { pipeline, mean_pooling } = await Promise.resolve().then(() => __importStar(require('@xenova/transformers')));
            this.pipe = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
                quantized: true,
            });
            logger_1.logger.info('✅ Local embedding model loaded');
        }
        const results = [];
        for (const text of texts) {
            const output = await this.pipe(text, { pooling: 'mean', normalize: true });
            results.push(Array.from(output.data));
        }
        return results;
    }
}
// ─── Embedding Service (singleton) ───────────────────────────────
class EmbeddingService {
    provider;
    constructor() {
        if (env_1.env.EMBEDDING_PROVIDER === 'openai') {
            logger_1.logger.info('Embedding provider: OpenAI ada-002');
            this.provider = new OpenAIProvider();
        }
        else {
            logger_1.logger.info('Embedding provider: Local MiniLM (free)');
            this.provider = new LocalProvider();
        }
    }
    get dimension() {
        return this.provider.dimension;
    }
    async embed(texts) {
        const start = Date.now();
        const vectors = await this.provider.embed(texts);
        logger_1.logger.debug({ count: texts.length, ms: Date.now() - start }, 'Embeddings generated');
        return vectors;
    }
    async embedOne(text) {
        const [vec] = await this.embed([text]);
        return vec;
    }
}
exports.embeddingService = new EmbeddingService();
//# sourceMappingURL=embeddingService.js.map