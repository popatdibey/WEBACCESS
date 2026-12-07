const buckets = new Map();

/**
 * Simple in-memory sliding window rate limiter for scan submissions.
 */
export function rateLimiter({ windowMs = 60_000, max = 30 } = {}) {
  return (req, res, next) => {
    const key = req.ip || 'anonymous';
    const now = Date.now();
    const entries = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);

    if (entries.length >= max) {
      return res.status(429).json({
        error: 'Rate limit exceeded. Please wait before submitting another request.',
        code: 'RATE_LIMITED',
      });
    }

    entries.push(now);
    buckets.set(key, entries);
    next();
  };
}
