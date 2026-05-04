import { RequestHandler } from 'express';
/**
 * Wraps an async route handler so that any rejected promise
 * is forwarded to Express's next() error handler automatically.
 */
export declare const asyncWrapper: (fn: RequestHandler) => RequestHandler;
//# sourceMappingURL=asyncWrapper.d.ts.map