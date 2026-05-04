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
exports.processBatch = processBatch;
const Document_model_1 = require("../../models/Document.model");
const embeddingService_1 = require("./embeddingService");
const logger_1 = require("../../utils/logger");
const env_1 = require("../../config/env");
async function processBatch(erpIds) {
    const docs = await Document_model_1.SearchDocumentModel.find({
        erpId: { $in: erpIds },
        embeddingStatus: 'pending',
    });
    if (docs.length === 0)
        return;
    // Batch into chunks respecting API rate limits
    const BATCH_SIZE = env_1.env.EMBEDDING_BATCH_SIZE;
    const batches = [];
    for (let i = 0; i < docs.length; i += BATCH_SIZE) {
        batches.push(docs.slice(i, i + BATCH_SIZE));
    }
    for (const batch of batches) {
        const texts = batch.map(d => d.text);
        try {
            const vectors = await embeddingService_1.embeddingService.embed(texts);
            // Import vectorStore lazily to avoid circular deps at module init
            const { vectorStore } = await Promise.resolve().then(() => __importStar(require('../vector/vectorStore')));
            for (let i = 0; i < batch.length; i++) {
                const doc = batch[i];
                const vector = vectors[i];
                // Upsert into vector store
                const vectorId = await vectorStore.upsert(doc.erpId, vector, {
                    type: doc.type,
                    roles: doc.roles,
                });
                // Update MongoDB record
                await Document_model_1.SearchDocumentModel.updateOne({ erpId: doc.erpId }, { embeddingStatus: 'indexed', vectorId });
            }
            logger_1.logger.info({ batchSize: batch.length }, '✅ Batch embedded and indexed');
        }
        catch (err) {
            logger_1.logger.error({ err, erpIds: batch.map(d => d.erpId) }, 'Batch embedding failed');
            // Mark all as failed
            await Document_model_1.SearchDocumentModel.updateMany({ erpId: { $in: batch.map(d => d.erpId) } }, { embeddingStatus: 'failed' });
            throw err;
        }
    }
}
//# sourceMappingURL=batchProcessor.js.map