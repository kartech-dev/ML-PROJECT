import rateLimit from 'express-rate-limit';

export const searchRateLimit = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 60,              // 60 requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests — please wait a moment' },
});

export const syncRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 5,               // 5 manual sync triggers per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many sync requests' },
});
