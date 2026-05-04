import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { redis } from '../config/redis';
import { env } from '../config/env';
import { isRedisAvailable } from '../config/redis';

export async function healthCheck(_req: Request, res: Response): Promise<void> {
  const mongoStatus = mongoose.connection.readyState === 1 ? 'ok' : 'error';
  let redisStatus = isRedisAvailable() ? 'ok' : 'disabled';

  if (isRedisAvailable()) {
    try {
      await redis.ping();
    } catch {
      redisStatus = 'error';
    }
  }

  const healthy = mongoStatus === 'ok';
  const status = healthy && redisStatus === 'ok'
    ? 'healthy'
    : healthy
      ? 'degraded'
      : 'unhealthy';

  res.status(healthy ? 200 : 503).json({
    status,
    version: '1.0.0',
    environment: env.NODE_ENV,
    mockMode: env.ERPNEXT_MOCK_MODE,
    embeddingProvider: env.EMBEDDING_PROVIDER,
    vectorStore: env.VECTOR_STORE,
    services: {
      mongodb: mongoStatus,
      redis: redisStatus,
    },
    timestamp: new Date().toISOString(),
  });
}
