import { hybridSearch, RankedResult } from '../vector/hybridSearch';
import { cacheService } from '../cache/cacheService';
import { logger } from '../../utils/logger';

export interface SearchRequest {
  query: string;
  userRoles: string[];
  type?: string;
  page?: number;
  pageSize?: number;
  sortBy?: 'relevance' | 'date' | 'amount';
}

export interface SearchResponse {
  results: RankedResult[];
  total: number;
  page: number;
  pageSize: number;
  query: string;
  cached: boolean;
  durationMs: number;
}

export async function search(req: SearchRequest): Promise<SearchResponse> {
  const { query, userRoles, type, page = 1, pageSize = 10, sortBy = 'relevance' } = req;
  const start = Date.now();

  // ── Cache check ──────────────────────────────────────────────
  const cacheKey = cacheService.buildSearchKey(query, type, userRoles, page);
  const cached = await cacheService.get<SearchResponse>(cacheKey);
  if (cached) {
    logger.debug({ cacheKey }, 'Cache hit');
    return { ...cached, cached: true, durationMs: Date.now() - start };
  }

  // ── Fetch more than we need for pagination ────────────────────
  const topK = pageSize * 5; // fetch extra for server-side pagination
  let results = await hybridSearch({ query, userRoles, type, topK });

  // ── Optional sort override ────────────────────────────────────
  if (sortBy === 'date') {
    results = results.sort((a, b) => {
      const dateA = String((a.metadata.postingDate ?? a.metadata.transactionDate) ?? '');
      const dateB = String((b.metadata.postingDate ?? b.metadata.transactionDate) ?? '');
      return dateB.localeCompare(dateA);
    });
  } else if (sortBy === 'amount') {
    results = results.sort((a, b) => {
      const amtA = Number(a.metadata.grandTotal ?? 0);
      const amtB = Number(b.metadata.grandTotal ?? 0);
      return amtB - amtA;
    });
  }

  const total = results.length;
  const start_idx = (page - 1) * pageSize;
  const paginated = results.slice(start_idx, start_idx + pageSize);

  const response: SearchResponse = {
    results: paginated,
    total,
    page,
    pageSize,
    query,
    cached: false,
    durationMs: Date.now() - start,
  };

  // Cache successful responses
  await cacheService.set(cacheKey, response);

  return response;
}
