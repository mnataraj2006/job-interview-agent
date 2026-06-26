import { Request, Response, NextFunction } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { extractBearerToken, verifyAccessToken } from '../utils/jwt.util';
import { UnauthorizedError, ErrorCode } from '../types/errors.types';

/**
 * authenticateUser middleware — verifies the JWT access token and
 * attaches the decoded user payload to req.user.
 *
 * Usage:
 *   router.get('/profile', authenticateUser, controller.getProfile)
 */
export const authenticateUser = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    // 1. Extract token from Authorization header
    const token = extractBearerToken(req.headers.authorization);

    if (!token) {
      throw new UnauthorizedError(
        'Access token is required. Provide it as: Authorization: Bearer <token>',
        ErrorCode.UNAUTHORIZED,
      );
    }

    // 2. Verify JWT signature + expiry
    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (jwtError) {
      if (jwtError instanceof TokenExpiredError) {
        throw new UnauthorizedError('Access token has expired. Please refresh your token.', ErrorCode.TOKEN_EXPIRED);
      }
      if (jwtError instanceof JsonWebTokenError) {
        throw new UnauthorizedError('Invalid access token.', ErrorCode.INVALID_TOKEN);
      }
      throw jwtError;
    }

    // 3. Attach user to request (lightweight — no DB query for performance)
    req.user = {
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * optionalAuth middleware — same as authenticateUser but does NOT fail
 * if no token is provided. Useful for routes that show different content
 * for authenticated vs anonymous users.
 */
export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const token = extractBearerToken(req.headers.authorization);

  if (!token) {
    return next(); // Proceed without user
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
    };
  } catch {
    // Silently ignore invalid tokens in optional auth
  }

  next();
};
