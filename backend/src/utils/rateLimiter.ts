import type { NextFunction, Request, Response } from 'express';

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  message: string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const allBuckets: Array<Map<string, Bucket>> = [];

function resolveClientIp(req: Request): string {
  // Prefer Vercel's platform-authenticated client IP header when deployed, otherwise Express req.ip
  if (process.env.VERCEL) {
    const vercelIp = req.headers['x-vercel-forwarded-for'];
    if (typeof vercelIp === 'string' && vercelIp.trim()) {
      return vercelIp.split(',')[0].trim();
    }
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

/**
 * Creates a lightweight fixed-window in-memory rate-limiting middleware keyed
 * by client IP so API quotas cannot be exhausted by burst requests.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const buckets = new Map<string, Bucket>();
  allBuckets.push(buckets);

  return function rateLimitMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const now = Date.now();
    if (buckets.size >= 500) {
      for (const [key, entry] of buckets) {
        if (now >= entry.resetAt) buckets.delete(key);
      }
      if (buckets.size >= 500) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) buckets.delete(oldestKey);
      }
    }

    const clientKey = resolveClientIp(req);
    const current = buckets.get(clientKey);

    if (!current || now >= current.resetAt) {
      const nextBucket: Bucket = { count: 1, resetAt: now + options.windowMs };
      buckets.set(clientKey, nextBucket);
      res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.maxRequests - 1)));
      res.setHeader('X-RateLimit-Reset', String(Math.ceil(nextBucket.resetAt / 1000)));
      next();
      return;
    }

    current.count += 1;
    const remaining = Math.max(0, options.maxRequests - current.count);
    res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(current.resetAt / 1000)));

    if (current.count > options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: options.message });
      return;
    }

    next();
  };
}

/**
 * Clears all registered in-memory rate-limit counters (intended for isolated tests).
 */
export function resetAllRateLimits(): void {
  for (const buckets of allBuckets) {
    buckets.clear();
  }
}
