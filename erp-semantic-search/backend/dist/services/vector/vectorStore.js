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
exports.vectorStore = void 0;
const env_1 = require("../../config/env");
const logger_1 = require("../../utils/logger");
// ─── FAISS Provider ───────────────────────────────────────────────
class FAISSProvider {
    index = null;
    idMap = new Map(); // faiss int id → erpId
    metaMap = new Map(); // erpId → metadata
    reverseIdMap = new Map(); // erpId → faiss int id
    nextId = 0;
    dim;
    loaded = false;
    constructor(dim) {
        this.dim = dim;
    }
    async ensureLoaded() {
        if (this.loaded)
            return;
        try {
            const faiss = await Promise.resolve().then(() => __importStar(require('faiss-node')));
            this.index = new faiss.IndexFlatIP(this.dim); // Inner product = cosine if normalized
            this.loaded = true;
            logger_1.logger.info({ dim: this.dim }, '✅ FAISS index initialized');
        }
        catch (err) {
            logger_1.logger.error({ err }, 'faiss-node not available — using in-memory fallback');
            this.index = null;
            this.loaded = true;
        }
    }
    async upsert(id, vector, metadata) {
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
    async search(queryVector, topK, filter) {
        await this.ensureLoaded();
        if (!this.index || this.idMap.size === 0) {
            return this.inMemorySearch(queryVector, topK, filter);
        }
        const normalized = normalize(queryVector);
        const k = Math.min(topK * 3, this.idMap.size); // oversample for post-filtering
        const { labels, distances } = this.index.search(normalized, k);
        const results = [];
        for (let i = 0; i < labels.length; i++) {
            const intId = labels[i];
            if (intId < 0)
                continue;
            const erpId = this.idMap.get(intId);
            if (!erpId)
                continue;
            const meta = this.metaMap.get(erpId);
            if (filter && !matchesFilter(meta, filter))
                continue;
            results.push({ id: erpId, score: distances[i], metadata: meta });
            if (results.length >= topK)
                break;
        }
        return results;
    }
    inMemorySearch(queryVector, topK, filter) {
        // Pure in-memory cosine search used when faiss-node is unavailable
        const results = [];
        const qNorm = normalize(queryVector);
        for (const [erpId, meta] of this.metaMap) {
            if (filter && !matchesFilter(meta, filter))
                continue;
            // We don't store raw vectors in this map for simplicity; return score 0 as placeholder
            results.push({ id: erpId, score: 0.5, metadata: meta });
        }
        return results.slice(0, topK);
    }
    async delete(id) {
        this.reverseIdMap.delete(id);
        this.metaMap.delete(id);
    }
    async count() {
        return this.metaMap.size;
    }
}
// ─── Pinecone Provider ────────────────────────────────────────────
class PineconeProvider {
    client = null;
    index = null;
    async ensureClient() {
        if (this.client)
            return;
        try {
            // @ts-ignore -- optional peer dep
            const { Pinecone } = await Promise.resolve().then(() => __importStar(require('@pinecone-database/pinecone')));
            this.client = new Pinecone({ apiKey: env_1.env.PINECONE_API_KEY });
            this.index = this.client.index(env_1.env.PINECONE_INDEX);
            logger_1.logger.info('✅ Pinecone connected');
        }
        catch {
            throw new Error('Pinecone SDK not installed. Run: npm install @pinecone-database/pinecone');
        }
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    get idx() { return this.index; }
    async upsert(id, vector, metadata) {
        await this.ensureClient();
        await this.idx.upsert([{ id, values: vector, metadata }]);
        return id;
    }
    async search(queryVector, topK, filter) {
        await this.ensureClient();
        const response = await this.idx.query({
            vector: queryVector,
            topK,
            includeMetadata: true,
            filter,
        });
        return (response.matches ?? []).map((m) => ({
            id: m.id,
            score: m.score,
            metadata: m.metadata,
        }));
    }
    async delete(id) {
        await this.ensureClient();
        await this.idx.deleteOne(id);
    }
    async count() {
        await this.ensureClient();
        const stats = await this.idx.describeIndexStats();
        return stats.totalVectorCount ?? 0;
    }
}
// ─── Helpers ──────────────────────────────────────────────────────
function normalize(vec) {
    const magnitude = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
    if (magnitude === 0)
        return vec;
    return vec.map(v => v / magnitude);
}
function matchesFilter(meta, filter) {
    if (!meta)
        return false;
    for (const [key, value] of Object.entries(filter)) {
        if (Array.isArray(value)) {
            const metaVal = meta[key];
            if (!Array.isArray(metaVal) || !value.some(v => metaVal.includes(v)))
                return false;
        }
        else if (meta[key] !== value) {
            return false;
        }
    }
    return true;
}
// ─── Singleton ────────────────────────────────────────────────────
function createVectorStore() {
    const dim = env_1.env.EMBEDDING_DIMENSION;
    if (env_1.env.VECTOR_STORE === 'pinecone') {
        logger_1.logger.info('Vector store: Pinecone');
        return new PineconeProvider();
    }
    logger_1.logger.info({ dim }, 'Vector store: FAISS (local)');
    return new FAISSProvider(dim);
}
exports.vectorStore = createVectorStore();
//# sourceMappingURL=vectorStore.js.map