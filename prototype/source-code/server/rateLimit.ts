import type { NextFunction, Request, Response } from 'express';

/**
 * Small per-device request limit. It lives in memory, so it resets when the server restarts
 * and each server instance counts on its own. Good enough for a demo; a real museum also
 * needs a limit at the hosting level.
 */
export function rateLimit(options: { windowMs: number; max: number; now?: () => number }) {
  const { windowMs, max, now = Date.now } = options;
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const time = now();
    if (hits.size > 5000) {
      for (const [key, entry] of hits) if (entry.resetAt <= time) hits.delete(key);
    }
    const key = req.ip ?? 'unknown';
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= time) {
      entry = { count: 0, resetAt: time + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - time) / 1000)));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
        code: 'TOO_MANY_REQUESTS',
      });
      return;
    }
    next();
  };
}
