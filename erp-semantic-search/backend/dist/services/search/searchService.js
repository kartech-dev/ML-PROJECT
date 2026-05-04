"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.search = search;
const hybridSearch_1 = require("../vector/hybridSearch");
const cacheService_1 = require("../cache/cacheService");
const logger_1 = require("../../utils/logger");
async function search(req) {
    const { query, userRoles, type, page = 1, pageSize = 10, sortBy = 'relevance' } = req;
    const start = Date.now();
    // ── Cache check ──────────────────────────────────────────────
    const cacheKey = cacheService_1.cacheService.buildSearchKey(query, type, userRoles, page);
    const cached = await cacheService_1.cacheService.get(cacheKey);
    if (cached) {
        logger_1.logger.debug({ cacheKey }, 'Cache hit');
        return { ...cached, cached: true, durationMs: Date.now() - start };
    }
    // ── Fetch more than we need for pagination ────────────────────
    const topK = pageSize * 5; // fetch extra for server-side pagination
    let results = await (0, hybridSearch_1.hybridSearch)({ query, userRoles, type, topK });
    // ── Optional sort override ────────────────────────────────────
    if (sortBy === 'date') {
        results = results.sort((a, b) => {
            const dateA = String((a.metadata.postingDate ?? a.metadata.transactionDate) ?? '');
            const dateB = String((b.metadata.postingDate ?? b.metadata.transactionDate) ?? '');
            return dateB.localeCompare(dateA);
        });
    }
    else if (sortBy === 'amount') {
        results = results.sort((a, b) => {
            const amtA = Number(a.metadata.grandTotal ?? 0);
            const amtB = Number(b.metadata.grandTotal ?? 0);
            return amtB - amtA;
        });
    }
    const total = results.length;
    const start_idx = (page - 1) * pageSize;
    const paginated = results.slice(start_idx, start_idx + pageSize);
    const response = {
        results: paginated,
        total,
        page,
        pageSize,
        query,
        cached: false,
        durationMs: Date.now() - start,
    };
    // Cache successful responses
    await cacheService_1.cacheService.set(cacheKey, response);
    return response;
}
//# sourceMappingURL=searchService.js.map