import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export function errorHandler(err: AppError, req: Request, res: Response, _next: NextFunction): void {
  const statusCode = err.statusCode ?? 500;
  const isOperational = err.isOperational ?? false;
  const exposeMessage = statusCode < 500 || process.env.NODE_ENV !== 'production';

  logger.error(
    {
      err,
      method: req.method,
      url: req.url,
      statusCode,
    },
    `${isOperational ? 'Operational' : 'Unexpected'} error`,
  );

  res.status(statusCode).json({
    error: {
      message: exposeMessage ? err.message : 'Internal server error',
      ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    },
  });
}
