import Redis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

const redisOptions = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  maxRetriesPerRequest: null, // Required for BullMQ
  enableReadyCheck: false,
  lazyConnect: true,
  ...(env.REDIS_PASSWORD ? { password: env.REDIS_PASSWORD } : {}),
};

let redisAvailable = false;

// Main Redis client (for caching)
export const redis = new Redis(redisOptions);

export function isRedisAvailable(): boolean {
  return redisAvailable;
}

// Separate client for BullMQ (BullMQ requires its own connection)
export function createBullMQConnection(): Redis {
  return new Redis(redisOptions);
}

redis.on('connect', () => {
  redisAvailable = true;
  logger.info('âœ… Redis connected');
});
redis.on('close', () => {
  redisAvailable = false;
  logger.warn('Redis connection closed');
});
redis.on('error', (err) => logger.error({ err }, 'Redis error'));
redis.on('reconnecting', () => logger.warn('Redis reconnecting...'));

export async function connectRedis(): Promise<boolean> {
  try {
    await redis.connect();
    redisAvailable = true;
    return true;
  } catch (err) {
    redisAvailable = false;

    if (env.NODE_ENV === 'production') {
      logger.error({ err }, 'âŒ Redis connection failed');
      process.exit(1);
    }

    logger.warn({ err }, 'Redis unavailable â€” continuing without cache and queue workers');
    return false;
  }
}

export async function disconnectRedis(): Promise<void> {
  if (!redisAvailable) {
    return;
  }

  await redis.quit();
  logger.info('Redis disconnected gracefully');
}
