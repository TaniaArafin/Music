import { describe, expect, it } from "vitest";
import { createRateLimiter } from "../rate-limit";

describe("createRateLimiter", () => {
  it("allows up to the limit inside the window", () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 1000 });
    expect([0, 10, 20].map((t) => limiter.take("u1", t))).toEqual([true, true, true]);
    expect(limiter.take("u1", 30)).toBe(false);
  });

  it("slides: old hits expire", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
    limiter.take("u1", 0);
    limiter.take("u1", 500);
    expect(limiter.take("u1", 900)).toBe(false);
    expect(limiter.take("u1", 1000)).toBe(true);
    expect(limiter.take("u1", 1100)).toBe(false);
    expect(limiter.take("u1", 1500)).toBe(true);
  });

  it("keeps users separate", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(limiter.take("a", 0)).toBe(true);
    expect(limiter.take("b", 0)).toBe(true);
    expect(limiter.take("a", 1)).toBe(false);
  });
});
