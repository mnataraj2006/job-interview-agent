import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { ValidationError } from '../types/errors.types';

/**
 * Middleware factory that validates request body, query, and params
 * against a Zod schema. Passes to next() on success, throws ValidationError on failure.
 *
 * Usage: router.post('/register', validate(registerSchema), controller.register)
 */
export const validate = (schema: AnyZodObject) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      // Parse all parts of the request
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        // Transform Zod errors into a clean field → messages map
        const details: Record<string, string[]> = {};

        error.errors.forEach((err) => {
          // Remove the "body." prefix from paths for cleaner client messages
          const field = err.path
            .filter((p) => p !== 'body' && p !== 'query' && p !== 'params')
            .join('.');

          const key = field || 'general';
          if (!details[key]) {
            details[key] = [];
          }
          details[key].push(err.message);
        });

        next(new ValidationError('Validation failed', details));
      } else {
        next(error);
      }
    }
  };
};
