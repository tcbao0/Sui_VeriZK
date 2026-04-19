import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { logger } from '../utils/logger';

/**
 * Creates a middleware that validates request body against a Zod schema.
 * Returns 400 Bad Request with Zod error details if validation fails.
 */
export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const error = result.error as ZodError;
      logger.warn('Body validation failed', {
        errors: error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });

      res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Request body validation failed.',
        details: error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }

    next();
  };
}