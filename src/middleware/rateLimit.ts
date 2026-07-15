import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

/** General API-wide limiter — generous, just a backstop against abuse. */
export const generalLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
});

/** Tighter limiter for listing creation — prevents spam/scraper abuse. */
export const createListingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many listings created. Try again later.' } },
});

/** Tighter limiter for reports — prevents brigading a competitor's listing. */
export const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many reports submitted. Try again later.' } },
});
