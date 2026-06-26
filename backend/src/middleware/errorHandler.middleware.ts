import { Request, Response, NextFunction } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import multer from 'multer';
import { AppError, ValidationError, ErrorCode } from '../types/errors.types';
import { logger } from '../utils/logger';

/**
 * Centralized Global Error Handler Middleware.
 * Must be the LAST middleware registered in Express.
 *
 * All errors thrown with next(error) or thrown from async routes
 * (with express-async-errors) are handled here.
 */
export const globalErrorHandler = (
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction, // Must have 4 params for Express to recognize as error handler
): void => {

  // ── Log the error ──────────────────────────────────────────────────────────
  const logContext = {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userId: (req.user as { userId?: string })?.userId ?? 'anonymous',
  };

  // ── Handle Known AppErrors (operational errors) ────────────────────────────
  if (error instanceof AppError) {
    if (error.statusCode >= 500) {
      logger.error(`[${error.statusCode}] ${error.message}`, { ...logContext, stack: error.stack });
    } else {
      logger.warn(`[${error.statusCode}] ${error.message}`, logContext);
    }

    const responseBody: Record<string, unknown> = {
      success: false,
      message: error.message,
      errorCode: error.errorCode,
    };

    // Include validation details if present
    if (error instanceof ValidationError && error.details) {
      responseBody.details = error.details;
    }

    res.status(error.statusCode).json(responseBody);
    return;
  }

  // ── Handle MongoDB Duplicate Key Error ────────────────────────────────────────────
  if (error.name === 'MongoError' && (error as Error & { code?: number }).code === 11000) {
    logger.warn('MongoDB duplicate key error', logContext);
    res.status(409).json({
      success: false,
      message: 'A resource with this value already exists.',
      errorCode: ErrorCode.EMAIL_ALREADY_EXISTS,
    });
    return;
  }

  // ── Handle JWT Errors (not caught by middleware) ───────────────────────────
  if (error instanceof TokenExpiredError) {
    res.status(401).json({
      success: false,
      message: 'Access token has expired.',
      errorCode: ErrorCode.TOKEN_EXPIRED,
    });
    return;
  }

  if (error instanceof JsonWebTokenError) {
    res.status(401).json({
      success: false,
      message: 'Invalid token.',
      errorCode: ErrorCode.INVALID_TOKEN,
    });
    return;
  }

  // ── Handle Multer Errors ───────────────────────────────────────────────────
  if (error instanceof multer.MulterError) {
    logger.warn(`Multer file upload error: ${error.message} (${error.code})`, logContext);
    
    // Customize message based on specific multer error codes if needed
    let message = `File upload error: ${error.message}`;
    if (error.code === 'LIMIT_FILE_SIZE') {
      message = 'File size limit exceeded. Please upload a smaller file.';
    }

    res.status(400).json({
      success: false,
      message,
      errorCode: ErrorCode.VALIDATION_ERROR,
    });
    return;
  }

  // ── Handle Mongoose CastError (invalid ObjectId) ───────────────────────────
  if (error.name === 'CastError') {
    res.status(400).json({
      success: false,
      message: 'Invalid ID format.',
      errorCode: ErrorCode.INVALID_INPUT,
    });
    return;
  }

  // ── Handle Mongoose ValidationError ────────────────────────────────────────
  if (error.name === 'ValidationError') {
    res.status(400).json({
      success: false,
      message: 'Mongoose document validation failed.',
      errorCode: ErrorCode.VALIDATION_ERROR,
    });
    return;
  }

  // ── Unhandled / Unexpected Errors ──────────────────────────────────────────
  logger.error('Unhandled error:', {
    ...logContext,
    error: error.message,
    stack: error.stack,
    name: error.name,
  });

  // Never expose internal details in production
  res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred. Please try again later.'
        : error.message,
    errorCode: ErrorCode.INTERNAL_ERROR,
  });
};

/**
 * 404 Not Found Handler — for unmatched routes.
 * Register BEFORE the global error handler, AFTER all routes.
 */
export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  const error = new AppError(
    `Route ${req.method} ${req.originalUrl} not found`,
    404,
    'ROUTE_NOT_FOUND',
  );
  next(error);
};
