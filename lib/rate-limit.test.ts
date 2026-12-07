import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SlidingWindowRateLimiter } from "./rate-limit";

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
});
