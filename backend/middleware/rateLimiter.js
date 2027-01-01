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

/**
 * Lightweight rate limiter for AI agent actions (question generation, etc.).
 * Keeps Gemini and Tavily API usage bounded against accidental loops or spam.
 */
export const aiActionRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 30, // max 30 agent calls per IP per window
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'Too many AI generation requests from this IP. Please wait a few minutes and try again.',
  },
});

/**
 * Lightweight rate limiter for public support ticket submissions.
 * Prevents spam flooding the SupportTicket collection.
 */
export const supportRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'Too many support submissions from this IP. Please wait a few minutes before sending another.',
  },
});
