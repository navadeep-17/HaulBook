import { AppError } from "../utils/errors.js";

// Fixed windows per process. Reject new keys at capacity until a window expires.
export function rateLimit(keyFor, limit, windowMs = 900_000) {
  const buckets = new Map();
  return (req, res, next) => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.end > now) break;
      buckets.delete(key);
    }
    const key = keyFor(req);
    const bucket = buckets.get(key) ?? { count: 0, end: now + windowMs };
    if (bucket.count >= limit || (!buckets.has(key) && buckets.size >= 10_000)) {
      res.set("Retry-After", String(Math.ceil((bucket.end - now) / 1000)));
      throw new AppError(429, "RATE_LIMITED", "Too many attempts. Try again later.");
    }
    bucket.count++;
    buckets.set(key, bucket);
    next();
  };
}
