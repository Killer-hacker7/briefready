import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getClientIp, SlidingWindowRateLimiter } from "./rate-limit";

describe("SlidingWindowRateLimiter", () => {
  it("allows up to maxRequests within the window and blocks the next", () => {
    const limiter = new SlidingWindowRateLimiter(3, 60_000);
    const t0 = 1_000_000;

    assert.equal(limiter.check("1.2.3.4", t0).allowed, true);
    assert.equal(limiter.check("1.2.3.4", t0 + 100).allowed, true);
    assert.equal(limiter.check("1.2.3.4", t0 + 200).allowed, true);

    const blocked = limiter.check("1.2.3.4", t0 + 300);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.remaining, 0);
    assert.ok(blocked.retryAfterSeconds >= 1);

    // Different IP is unaffected
    assert.equal(limiter.check("5.6.7.8", t0 + 300).allowed, true);

    // After window expires, requests are allowed again
    assert.equal(limiter.check("1.2.3.4", t0 + 60_001).allowed, true);
  });

  it("prefers platform-set x-vercel-forwarded-for and x-real-ip over spoofable x-forwarded-for", () => {
    const reqWithVercel = new Request("https://example.com", {
      headers: {
        "x-forwarded-for": "9.9.9.9",
        "x-real-ip": "8.8.8.8",
        "x-vercel-forwarded-for": "203.0.113.10, 10.0.0.1",
      },
    });
    assert.equal(getClientIp(reqWithVercel), "203.0.113.10");

    const reqWithRealIp = new Request("https://example.com", {
      headers: {
        "x-forwarded-for": "9.9.9.9",
        "x-real-ip": "198.51.100.4",
      },
    });
    assert.equal(getClientIp(reqWithRealIp), "198.51.100.4");
  });
});
