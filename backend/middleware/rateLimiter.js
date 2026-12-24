import { rateLimit } from 'express-rate-limit';

/**
 * Lightweight rate limiter for AI-backed upload requests.
 * Protects RAM (multer memoryStorage) and Gemini API quota from spam or runaway loops.
 */
export const uploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20, // max 20 uploads per IP per window
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'Too many resume uploads from this IP. Please wait a few minutes and try again.',
  },
});
