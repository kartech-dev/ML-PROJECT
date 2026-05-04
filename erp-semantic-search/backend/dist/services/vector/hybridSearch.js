"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hybridSearch = hybridSearch;
const Document_model_1 = require("../../models/Document.model");
const vectorStore_1 = require("./vectorStore");
const embeddingService_1 = require("../embedding/embeddingService");
const logger_1 = require("../../utils/logger");
// â”€â”€â”€ Reciprocal Rank Fusion â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// RRF(d) = Î£ 1 / (k + rank(d))  where k=60 is a standard constant
const RRF_K = 60;
function rrfFuse(semanticResults, keywordResults, semanticWeight) {
    const scores = new Map();
    semanticResults.forEach(({ id }, rank) => {
        const entry = scores.get(id) ?? { semantic: 0, keyword: 0, rrf: 0 };
        entry.semantic = semanticResults[rank]?.score ?? 0;
        entry.rrf += semanticWeight * (1 / (RRF_K + rank + 1));
        scores.set(id, entry);
    });
    keywordResults.forEach(({ id }, rank) => {
        const entry = scores.get(id) ?? { semantic: 0, keyword: 0, rrf: 0 };
        entry.keyword = keywordResults[rank]?.score ?? 0;
        entry.rrf += (1 - semanticWeight) * (1 / (RRF_K + rank + 1));
        scores.set(id, entry);
    });
    return scores;
}
function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function extractQueryTerms(query) {
    return query
        .toLowerCase()
        .split(/\s+/)
        .map((term) => term.trim())
        .filter((term) => term.length >= 2)
        .slice(0, 8);
}
async function runKeywordFallback(query, userRoles, type, oversample) {
    const terms = extractQueryTerms(query);
    if (terms.length === 0) {
        return [];
    }
    const pattern = new RegExp(terms.map(escapeRegex).join('|'), 'i');
    const fallbackQuery = {
        $or: [{ title: pattern }, { text: pattern }],
        roles: { $in: userRoles },
    };
    if (type) {
        fallbackQuery['type'] = type;
    }
    const docs = await Document_model_1.SearchDocumentModel.find(fallbackQuery, {
        erpId: 1,
        title: 1,
        text: 1,
    })
        .limit(oversample)
        .lean();
    return docs
        .map((doc) => {
        const haystack = `${doc.title} ${doc.text}`.toLowerCase();
        const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
        return { id: doc.erpId, score };
    })
        .filter((hit) => hit.score > 0)
        .sort((a, b) => b.score - a.score);
}
// â”€â”€â”€ Hybrid Search â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
async function hybridSearch(options) {
    const { query, userRoles, type, topK = 10, semanticWeight = 0.7, } = options;
    const oversample = topK * 3;
    const vectorFilter = {};
    if (type) {
        vectorFilter['type'] = type;
    }
    const indexedDocFilter = {
        embeddingStatus: 'indexed',
        roles: { $in: userRoles },
        ...(type ? { type } : {}),
    };
    // â”€â”€ Leg 1: Semantic Search â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    let semanticHits = [];
    const hasIndexedDocs = await Document_model_1.SearchDocumentModel.exists(indexedDocFilter);
    if (hasIndexedDocs) {
        try {
            const queryVector = await embeddingService_1.embeddingService.embedOne(query);
            semanticHits = await vectorStore_1.vectorStore.search(queryVector, oversample, vectorFilter);
        }
        catch (err) {
            logger_1.logger.warn({ err }, 'Semantic search unavailable â€” falling back to keyword only');
        }
    }
    else {
        logger_1.logger.debug('Skipping semantic search because no indexed documents are available yet');
    }
    // â”€â”€ Leg 2: Keyword Search (MongoDB $text with regex fallback) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    let keywordHits = [];
    const keywordQuery = {
        $text: { $search: query },
        roles: { $in: userRoles },
    };
    if (type) {
        keywordQuery['type'] = type;
    }
    try {
        const keywordDocs = await Document_model_1.SearchDocumentModel.find(keywordQuery, {
            score: { $meta: 'textScore' },
            erpId: 1,
        })
            .sort({ score: { $meta: 'textScore' } })
            .limit(oversample)
            .lean();
        keywordHits = keywordDocs.map((doc) => ({ id: doc.erpId, score: doc.score ?? 0 }));
    }
    catch (err) {
        logger_1.logger.warn({ err }, 'MongoDB text search failed â€” using regex fallback');
        keywordHits = await runKeywordFallback(query, userRoles, type, oversample);
    }
    // â”€â”€ Fusion via RRF â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const fusedScores = rrfFuse(semanticHits, keywordHits, semanticWeight);
    const candidateIds = Array.from(fusedScores.keys());
    if (candidateIds.length === 0) {
        return [];
    }
    // Fetch full documents from MongoDB
    const docs = await Document_model_1.SearchDocumentModel.find({
        erpId: { $in: candidateIds },
        roles: { $in: userRoles },
        ...(type ? { type } : {}),
    }).lean();
    const docMap = new Map(docs.map((doc) => [doc.erpId, doc]));
    // Build ranked results
    const ranked = [];
    for (const [id, scores] of fusedScores) {
        const doc = docMap.get(id);
        if (!doc) {
            continue;
        }
        ranked.push({
            erpId: doc.erpId,
            type: doc.type,
            title: doc.title,
            text: doc.text,
            metadata: doc.metadata,
            score: scores.rrf,
            semanticScore: scores.semantic,
            keywordScore: scores.keyword,
            roles: doc.roles,
        });
    }
    ranked.sort((a, b) => b.score - a.score);
    return ranked.slice(0, topK);
}
//# sourceMappingURL=hybridSearch.js.map