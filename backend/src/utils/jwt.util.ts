import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '../config/env.config';

// ─── Token Payload Types ───────────────────────────────────────────────────────
export interface AccessTokenPayload {
  userId: string;
  email: string;
  name: string;
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenVersion?: number;
  iat?: number;
  exp?: number;
}

// ─── Token Generation ──────────────────────────────────────────────────────────

/**
 * Generates a short-lived JWT access token (15 minutes default).
 */
export const generateAccessToken = (payload: Omit<AccessTokenPayload, 'iat' | 'exp'>): string => {
  const options: SignOptions = {
    expiresIn: config.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
    algorithm: 'HS256',
  };
  return jwt.sign(payload, config.JWT_ACCESS_SECRET, options);
};

/**
 * Generates a long-lived JWT refresh token (7 days default).
 */
export const generateRefreshToken = (payload: Omit<RefreshTokenPayload, 'iat' | 'exp'>): string => {
  const options: SignOptions = {
    expiresIn: config.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
    algorithm: 'HS256',
  };
  return jwt.sign(payload, config.JWT_REFRESH_SECRET, options);
};

// ─── Token Verification ────────────────────────────────────────────────────────

/**
 * Verifies and decodes an access token.
 * Throws JsonWebTokenError or TokenExpiredError on failure.
 */
export const verifyAccessToken = (token: string): AccessTokenPayload => {
  const decoded = jwt.verify(token, config.JWT_ACCESS_SECRET, {
    algorithms: ['HS256'],
  }) as AccessTokenPayload;
  return decoded;
};

/**
 * Verifies and decodes a refresh token.
 * Throws JsonWebTokenError or TokenExpiredError on failure.
 */
export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  const decoded = jwt.verify(token, config.JWT_REFRESH_SECRET, {
    algorithms: ['HS256'],
  }) as RefreshTokenPayload;
  return decoded;
};

/**
 * Extracts the bearer token from an Authorization header.
 * Returns null if the header is missing or malformed.
 */
export const extractBearerToken = (authHeader: string | undefined): string | null => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.split(' ')[1];
  return token ?? null;
};

/**
 * Generates both access and refresh tokens for a user.
 */
export const generateTokenPair = (userId: string, email: string, name: string) => {
  const accessToken = generateAccessToken({ userId, email, name });
  const refreshToken = generateRefreshToken({ userId });
  return { accessToken, refreshToken };
};
