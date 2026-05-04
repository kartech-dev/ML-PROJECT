"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchController = searchController;
const searchService_1 = require("../services/search/searchService");
const logger_1 = require("../utils/logger");
async function searchController(req, res) {
    const { q: query, type, page = '1', pageSize = '10', sort = 'relevance', } = req.query;
    if (!query || query.trim().length === 0) {
        res.status(400).json({ error: 'Query parameter "q" is required' });
        return;
    }
    if (query.length > 500) {
        res.status(400).json({ error: 'Query too long (max 500 characters)' });
        return;
    }
    const userRoles = req.user?.roles ?? ['Guest'];
    const result = await (0, searchService_1.search)({
        query: query.trim(),
        userRoles,
        type: type,
        page: Math.max(1, parseInt(page, 10)),
        pageSize: Math.min(50, Math.max(1, parseInt(pageSize, 10))),
        sortBy: sort,
    });
    logger_1.logger.info({ query, type, userRoles: userRoles.length, results: result.total, ms: result.durationMs }, 'Search completed');
    res.json(result);
}
//# sourceMappingURL=search.controller.js.map