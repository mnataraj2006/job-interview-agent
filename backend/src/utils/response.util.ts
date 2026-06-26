import { Response } from 'express';
import { config } from '../config/env.config';

// ─── Success Response Helper ───────────────────────────────────────────────────
export const sendSuccess = <T>(
  res: Response,
  message: string,
  data: T,
  statusCode: number = 200,
): Response => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

// ─── Error Response Helper ─────────────────────────────────────────────────────
export const sendError = (
  res: Response,
  message: string,
  errorCode: string,
  statusCode: number = 500,
): Response => {
  return res.status(statusCode).json({
    success: false,
    message,
    errorCode,
  });
};

// ─── Refresh Token Cookie Options ──────────────────────────────────────────────
export const getRefreshTokenCookieOptions = () => ({
  httpOnly: true,
  secure: config.NODE_ENV === 'production',
  sameSite: (config.NODE_ENV === 'production' ? 'strict' : 'lax') as 'strict' | 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
  path: '/api/auth', // Scoped to auth routes only
});

// ─── Clear Refresh Token Cookie ─────────────────────────────────────────────────
export const clearRefreshTokenCookie = (res: Response): void => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: (config.NODE_ENV === 'production' ? 'strict' : 'lax') as 'strict' | 'lax',
    path: '/api/auth',
  });
};
