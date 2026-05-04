import { Request, Response, NextFunction } from 'express';
import { createHash } from 'crypto';
import { erpClient } from '../services/erp/erpClient';
import { CachedUserModel } from '../models/User.model';
import { redis } from '../config/redis';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export interface AuthenticatedUser {
  name: string;
  roles: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers['authorization'];

  // ── Allow unauthenticated health check ───────────────────────
  if (req.path === '/api/health') {
    return next();
  }

  if (!authHeader) {
    res.status(401).json({ error: 'Missing Authorization header' });
    return;
  }

  // Expected: "token api_key:api_secret"
  const match = authHeader.match(/^token\s+(.+):(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Invalid Authorization format. Use: token api_key:api_secret' });
    return;
  }

  const [, apiKey, apiSecret] = match;
  const tokenHash = hashToken(`${apiKey}:${apiSecret}`);
  const cacheKey = `session:${tokenHash}`;

  // ── Check Redis cache first ──────────────────────────────────
  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      req.user = JSON.parse(cached) as AuthenticatedUser;
      return next();
    }
  } catch {
    // Redis failure is non-fatal; fall through to ERP validation
  }

  // ── Validate against ERPNext ─────────────────────────────────
  const erpUser = await erpClient.validateToken(apiKey, apiSecret);
  if (!erpUser) {
    res.status(401).json({ error: 'Invalid ERP credentials' });
    return;
  }

  const user: AuthenticatedUser = {
    name: erpUser.user,
    roles: erpUser.roles,
  };

  // ── Cache in Redis ───────────────────────────────────────────
  try {
    await redis.setex(cacheKey, env.REDIS_SESSION_TTL, JSON.stringify(user));
  } catch {
    // Non-fatal
  }

  logger.debug({ user: user.name, roles: user.roles }, 'User authenticated');
  req.user = user;
  next();
}
