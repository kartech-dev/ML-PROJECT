import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';

import searchRouter from './routes/search.routes';
import syncRouter from './routes/sync.routes';
import healthRouter from './routes/health.routes';
import { errorHandler } from './middleware/errorHandler';
import { syncQueue, embeddingQueue } from './workers/queue';
import { env } from './config/env';
import { isRedisAvailable } from './config/redis';

export function createApp(): express.Application {
  const app = express();

  // ── Security ───────────────────────────────────────────────────
  app.use(helmet());
  app.use(cors({
    origin: env.NODE_ENV === 'production'
      ? process.env.FRONTEND_URL ?? 'http://localhost:5173'
      : '*',
    credentials: true,
  }));

  // ── Parsing & Compression ─────────────────────────────────────
  app.use(compression());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // ── Logging ───────────────────────────────────────────────────
  if (env.NODE_ENV !== 'test') {
    app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  // ── Bull Board (Queue Dashboard) ──────────────────────────────
  if (isRedisAvailable()) {
    const serverAdapter = new ExpressAdapter();
    serverAdapter.setBasePath('/admin/queues');
    createBullBoard({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      queues: [new BullMQAdapter(syncQueue) as any, new BullMQAdapter(embeddingQueue) as any],
      serverAdapter,
    });
    app.use('/admin/queues', serverAdapter.getRouter());
  }

  // ── API Routes ────────────────────────────────────────────────
  app.use('/api/health', healthRouter);
  app.use('/api/search', searchRouter);
  app.use('/api/sync', syncRouter);

  // ── 404 ──────────────────────────────────────────────────────
  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // ── Error Handler (must be last) ──────────────────────────────
  app.use(errorHandler);

  return app;
}
