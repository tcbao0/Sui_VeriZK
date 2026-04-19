/**
 * Simple in-memory rate limiter.
 * Limits: 10 votes per IP per minute.
 *
 * Production: Replace with Redis sliding window rate limiter.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();
const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS = 10;

export function checkRateLimit(ip: string): { allowed: boolean; retryAfter?: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= MAX_REQUESTS) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count++;
  return { allowed: true };
}

export function getClientIp(req: { ip?: string; 'x-forwarded-for'?: string }): string {
  return (
    (req as { 'x-forwarded-for'?: string })['x-forwarded-for']?.split(',')[0].trim() ??
    req.ip ??
    'unknown'
  );
}
