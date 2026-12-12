import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BUSY_ERROR_MESSAGE,
  callGeminiWithRetryAndFallback,
  DEFAULT_FALLBACK_GEMINI_MODEL,
  GeminiUpstreamError,
  MAX_UPSTREAM_CALLS_PER_REQUEST,
  PER_ATTEMPT_TIMEOUT_MS,
  TOTAL_TRIAGE_BUDGET_MS,
} from "./gemini";

function okGeminiResponse(payload: unknown): Response {
  return new Response(
    JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}

function statusResponse(status: number): Response {
  return new Response(JSON.stringify({ error: { message: "upstream error" } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("callGeminiWithRetryAndFallback", () => {
  it("retries simulated 503 once with 1s delay and succeeds", async () => {
    const calledUrls: string[] = [];
    const sleepCalls: number[] = [];
    let attempt = 0;

    const fakeFetch: typeof fetch = async (input) => {
      calledUrls.push(String(input));
      attempt++;
      if (attempt === 1) {
        return statusResponse(503);
      }
      return okGeminiResponse({ ok: true });
    };

    const result = await callGeminiWithRetryAndFallback({
      text: "Need a website",
      model: "gemini-3.5-flash-lite",
      fallbackModel: DEFAULT_FALLBACK_GEMINI_MODEL,
      apiKey: "test-key-not-real",
      retryNudge: false,
      fetchFn: fakeFetch,
      sleepFn: async (ms) => {
        sleepCalls.push(ms);
      },
      nowFn: () => 1_000_000,
    });

    assert.equal(result.model, "gemini-3.5-flash-lite");
    assert.deepEqual(result.rawOutput, { ok: true });
    assert.equal(calledUrls.length, 2);
    assert.deepEqual(sleepCalls, [1000]);
  });

  it("falls back immediately to gemini-3.1-flash-lite after 1 retry if primary model keeps returning 503", async () => {
    const calledModels: string[] = [];
    const sleepCalls: number[] = [];

    const fakeFetch: typeof fetch = async (input) => {
      const url = String(input);
      const match = url.match(/\/models\/([^:]+):generateContent/);
      const model = match ? decodeURIComponent(match[1]) : "unknown";
      calledModels.push(model);

      if (model === "gemini-3.5-flash-lite") {
        return statusResponse(503);
      }
      return okGeminiResponse({ fallback: true });
    };

    const result = await callGeminiWithRetryAndFallback({
      text: "Need a website",
      model: "gemini-3.5-flash-lite",
      fallbackModel: DEFAULT_FALLBACK_GEMINI_MODEL,
      apiKey: "test-key-not-real",
      retryNudge: false,
      fetchFn: fakeFetch,
      sleepFn: async (ms) => {
        sleepCalls.push(ms);
      },
      nowFn: () => 1_000_000,
    });

    assert.equal(result.model, "gemini-3.1-flash-lite");
    assert.deepEqual(result.rawOutput, { fallback: true });
    assert.deepEqual(calledModels, [
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
    ]);
    assert.deepEqual(sleepCalls, [1000]);
  });

  it("returns friendly busy message when both primary and fallback return 503", async () => {
    const fakeFetch: typeof fetch = async () => statusResponse(503);

    await assert.rejects(
      () =>
        callGeminiWithRetryAndFallback({
          text: "Need a website",
          model: "gemini-3.8-flash",
          fallbackModel: DEFAULT_FALLBACK_GEMINI_MODEL,
          apiKey: "test-key-not-real",
          retryNudge: false,
          fetchFn: fakeFetch,
          sleepFn: async () => {},
          nowFn: () => 1_000_000,
        }),
      (err: unknown) => {
        assert.ok(err instanceof GeminiUpstreamError);
        assert.equal(err.status, 502);
        assert.equal(err.code, "MODEL_ERROR");
        assert.equal(err.message, BUSY_ERROR_MESSAGE);
        return true;
      }
    );
  });

  it("retries 429 and network errors and surfaces friendly busy message on exhaustion", async () => {
    const sleepCalls: number[] = [];
    let calls = 0;

    const fakeFetch: typeof fetch = async () => {
      calls++;
      if (calls === 1) {
        return statusResponse(429);
      }
      throw new TypeError("fetch failed");
    };

    await assert.rejects(
      () =>
        callGeminiWithRetryAndFallback({
          text: "Need a website",
          model: "gemini-3.8-flash",
          fallbackModel: DEFAULT_FALLBACK_GEMINI_MODEL,
          apiKey: "test-key-not-real",
          retryNudge: false,
          fetchFn: fakeFetch,
          sleepFn: async (ms) => {
            sleepCalls.push(ms);
          },
          nowFn: () => 1_000_000,
        }),
      (err: unknown) => {
        assert.ok(err instanceof GeminiUpstreamError);
        assert.equal(err.message, BUSY_ERROR_MESSAGE);
        return true;
      }
    );

    assert.equal(calls, 3);
    assert.deepEqual(sleepCalls, [1000]);
  });

  it("retries once on timeout (AbortError) and fails over to gemini-3.1-flash-lite; uses 25s per-attempt timeout", async () => {
    assert.equal(PER_ATTEMPT_TIMEOUT_MS, 25_000);

    const calledModels: string[] = [];
    const sleepCalls: number[] = [];
    let sawAbortSignal = false;

    const fakeFetch: typeof fetch = async (input, init) => {
      sawAbortSignal = init?.signal instanceof AbortSignal;
      const url = String(input);
      const match = url.match(/\/models\/([^:]+):generateContent/);
      const model = match ? decodeURIComponent(match[1]) : "unknown";
      calledModels.push(model);

      if (model === "gemini-3.5-flash-lite") {
        throw new DOMException("The operation was aborted.", "AbortError");
      }
      return okGeminiResponse({ recovered: true });
    };

    const result = await callGeminiWithRetryAndFallback({
      text: "Need a website",
      model: "gemini-3.5-flash-lite",
      fallbackModel: DEFAULT_FALLBACK_GEMINI_MODEL,
      apiKey: "test-key-not-real",
      retryNudge: false,
      fetchFn: fakeFetch,
      sleepFn: async (ms) => {
        sleepCalls.push(ms);
      },
      nowFn: () => 1_000_000,
    });

    assert.equal(sawAbortSignal, true);
    assert.equal(result.model, "gemini-3.1-flash-lite");
    assert.deepEqual(result.rawOutput, { recovered: true });
    assert.deepEqual(calledModels, [
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
    ]);
    assert.deepEqual(sleepCalls, [1000]);
  });

  it("stops retrying when remaining time budget is smaller than retry delay", async () => {
    let clock = 0;
    let calls = 0;

    const fakeFetch: typeof fetch = async () => {
      calls++;
      clock += 1_500;
      return statusResponse(503);
    };

    await assert.rejects(
      () =>
        callGeminiWithRetryAndFallback({
          text: "Need a website",
          model: "gemini-3.8-flash",
          fallbackModel: DEFAULT_FALLBACK_GEMINI_MODEL,
          apiKey: "test-key-not-real",
          retryNudge: false,
          totalBudgetMs: 2_000,
          fetchFn: fakeFetch,
          sleepFn: async (ms) => {
            clock += ms;
          },
          nowFn: () => clock,
        }),
      (err: unknown) => {
        assert.ok(err instanceof GeminiUpstreamError);
        assert.equal(err.message, BUSY_ERROR_MESSAGE);
        return true;
      }
    );

    assert.equal(calls, 1);
  });

  it("does not retry non-transient 400 errors", async () => {
    let calls = 0;
    const fakeFetch: typeof fetch = async () => {
      calls++;
      return statusResponse(400);
    };

    await assert.rejects(
      () =>
        callGeminiWithRetryAndFallback({
          text: "Need a website",
          model: "gemini-3.8-flash",
          fallbackModel: DEFAULT_FALLBACK_GEMINI_MODEL,
          apiKey: "test-key-not-real",
          retryNudge: false,
          fetchFn: fakeFetch,
          sleepFn: async () => {},
          nowFn: () => 1_000_000,
        }),
      (err: unknown) => {
        assert.ok(err instanceof GeminiUpstreamError);
        assert.equal(err.status, 502);
        assert.equal(err.code, "MODEL_ERROR");
        return true;
      }
    );

    assert.equal(calls, 1);
  });

  it("throws 504 TIMEOUT immediately when remaining totalBudgetMs is already exhausted", async () => {
    let calls = 0;
    const fakeFetch: typeof fetch = async () => {
      calls++;
      return okGeminiResponse({ ok: true });
    };

    await assert.rejects(
      () =>
        callGeminiWithRetryAndFallback({
          text: "Need a website",
          model: "gemini-3.8-flash",
          fallbackModel: DEFAULT_FALLBACK_GEMINI_MODEL,
          apiKey: "test-key-not-real",
          retryNudge: true,
          totalBudgetMs: 0,
          fetchFn: fakeFetch,
          sleepFn: async () => {},
          nowFn: () => 1_000_000,
        }),
      (err: unknown) => {
        assert.ok(err instanceof GeminiUpstreamError);
        assert.equal(err.status, 504);
        assert.equal(err.code, "TIMEOUT");
        return true;
      }
    );

    assert.equal(calls, 0);
  });

  it("caps upstream calls at 3 across shared schema-retry budget and enforces 40s total deadline", async () => {
    assert.equal(MAX_UPSTREAM_CALLS_PER_REQUEST, 3);
    assert.equal(TOTAL_TRIAGE_BUDGET_MS, 40_000);

    let totalCalls = 0;
    let remainingCalls = MAX_UPSTREAM_CALLS_PER_REQUEST;

    const fakeFetch: typeof fetch = async () => {
      totalCalls++;
      if (totalCalls === 1) {
        return statusResponse(503);
      }
      return okGeminiResponse({ invalid: true });
    };

    for (let attempt = 0; attempt < 2; attempt++) {
      if (remainingCalls <= 0) break;
      const res = await callGeminiWithRetryAndFallback({
        text: "Need a website",
        model: "gemini-3.5-flash-lite",
        fallbackModel: DEFAULT_FALLBACK_GEMINI_MODEL,
        apiKey: "test-key",
        retryNudge: attempt === 1,
        maxCalls: remainingCalls,
        fetchFn: fakeFetch,
        sleepFn: async () => {},
        nowFn: () => 1_000_000,
      });
      remainingCalls -= res.callsMade;
    }

    assert.equal(totalCalls, 3);
    assert.equal(remainingCalls, 0);
  });
});
