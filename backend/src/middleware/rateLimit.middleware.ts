import rateLimit from 'express-rate-limit';
import { config } from '../config/env.config';
import { ErrorCode } from '../types/errors.types';

// ─── Standard API Rate Limiter ─────────────────────────────────────────────────
// Applied globally: 100 requests per 15 minutes per IP
export const globalRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX,
  standardHeaders: true,  // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false,   // Disable `X-RateLimit-*` headers
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again later.',
    errorCode: ErrorCode.RATE_LIMIT_EXCEEDED,
  },
  skipSuccessfulRequests: false,
});

// ─── Auth Route Rate Limiter ───────────────────────────────────────────────────
// Stricter limit: 10 requests per 15 minutes per IP on auth endpoints
// Protects against credential stuffing and brute force attacks
export const authRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
    errorCode: ErrorCode.RATE_LIMIT_EXCEEDED,
  },
  skipSuccessfulRequests: false,
  // Skip limiting for successful logins to avoid penalizing legitimate users
  // (optional — uncomment if you want to skip successful requests)
  // skipSuccessfulRequests: true,
});

// ─── Password Reset Rate Limiter ───────────────────────────────────────────────
// Very strict: 3 requests per hour
export const passwordResetRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many password reset attempts. Please try again in 1 hour.',
    errorCode: ErrorCode.RATE_LIMIT_EXCEEDED,
  },
});
