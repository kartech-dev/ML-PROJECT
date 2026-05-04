import { redis } from '../../config/redis';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';

const PREFIX = 'erp-search:';

export const cacheService = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await redis.get(PREFIX + key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch (err) {
      logger.warn({ err, key }, 'Cache get error');
      return null;
    }
  },

  async set(key: string, value: unknown, ttlSeconds = env.REDIS_CACHE_TTL): Promise<void> {
    try {
      await redis.setex(PREFIX + key, ttlSeconds, JSON.stringify(value));
    } catch (err) {
      logger.warn({ err, key }, 'Cache set error');
    }
  },

  async del(key: string): Promise<void> {
    try {
      await redis.del(PREFIX + key);
    } catch (err) {
      logger.warn({ err, key }, 'Cache del error');
    }
  },

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(PREFIX + pattern);
      if (keys.length > 0) await redis.del(...keys);
    } catch (err) {
      logger.warn({ err, pattern }, 'Cache invalidate error');
    }
  },

  buildSearchKey(query: string, type: string | undefined, roles: string[], page: number): string {
    const roleHash = roles.sort().join(',');
    return `search:${query}:${type ?? 'all'}:${roleHash}:p${page}`;
  },
};
