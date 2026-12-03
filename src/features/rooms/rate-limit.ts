// In-memory sliding-window rate limiter. Per server instance only, which is enough to stop
// a runaway client from flooding a room; it isn't a security boundary across instances.

export type RateLimiter = {
  /** Records an attempt and returns true when it is allowed. */
  take: (key: string, now?: number) => boolean;
  reset: () => void;
};

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    take(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      // Keep memory bounded: forget keys with no recent hits now and then.
      if (hits.size > 1000) {
        for (const [k, times] of hits) if (times.every((time) => now - time >= windowMs)) hits.delete(k);
      }
      return true;
    },
    reset() {
      hits.clear();
    },
  };
}
