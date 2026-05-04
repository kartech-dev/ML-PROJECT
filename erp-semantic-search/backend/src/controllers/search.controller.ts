import { Request, Response } from 'express';
import { search } from '../services/search/searchService';
import { logger } from '../utils/logger';

export async function searchController(req: Request, res: Response): Promise<void> {
  const {
    q: query,
    type,
    page = '1',
    pageSize = '10',
    sort = 'relevance',
  } = req.query as Record<string, string>;

  if (!query || query.trim().length === 0) {
    res.status(400).json({ error: 'Query parameter "q" is required' });
    return;
  }

  if (query.length > 500) {
    res.status(400).json({ error: 'Query too long (max 500 characters)' });
    return;
  }

  const userRoles = req.user?.roles ?? ['Guest'];

  const result = await search({
    query: query.trim(),
    userRoles,
    type: type as any,
    page: Math.max(1, parseInt(page, 10)),
    pageSize: Math.min(50, Math.max(1, parseInt(pageSize, 10))),
    sortBy: sort as any,
  });

  logger.info(
    { query, type, userRoles: userRoles.length, results: result.total, ms: result.durationMs },
    'Search completed',
  );

  res.json(result);
}
