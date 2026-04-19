import { Request, Response, NextFunction } from 'express';
import { checkRateLimit, getClientIp } from '../utils/rateLimit';
import { logger } from '../utils/logger';

/**
 * Express middleware for rate limiting.
 * Returns 429 Too Many Requests if the client exceeds the limit.
 */
export function rateLimitMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  const ip = getClientIp(_req);
  const result = checkRateLimit(ip);

  if (!result.allowed) {
    logger.warn('Rate limit exceeded', { ip, retryAfter: result.retryAfter });
    res.status(429).set('Retry-After', String(result.retryAfter ?? 60)).json({
      success: false,
      error: 'RATE_LIMIT_EXCEEDED',
      errorMessage: 'Too many requests. Please try again later.',
      retryAfter: result.retryAfter,
    });
    return;
  }

  next();
}
