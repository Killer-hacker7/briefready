import { GEMINI_TEMPERATURE } from "./constants";
import {
  buildTriageSystemPrompt,
  buildTriageUserPrompt,
  GEMINI_TRIAGE_RESPONSE_SCHEMA,
} from "./prompt";
import type { ProfileId } from "./schema";

export const DEFAULT_FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";
export const UPSTREAM_RETRY_DELAYS_MS = [1000] as const;
export const TOTAL_TRIAGE_BUDGET_MS = 40_000;
export const PER_ATTEMPT_TIMEOUT_MS = 25_000;
export const MAX_UPSTREAM_CALLS_PER_REQUEST = 3;
export const BUSY_ERROR_MESSAGE = "The AI service is busy, please try again.";

export type GeminiErrorCode = "RATE_LIMITED" | "MODEL_ERROR" | "TIMEOUT";

export class GeminiUpstreamError extends Error {
  readonly status: number;
  readonly code: GeminiErrorCode;

  constructor(status: number, code: GeminiErrorCode, message: string) {
    super(message);
    this.name = "GeminiUpstreamError";
    this.status = status;
    this.code = code;
  }
}

export interface CallGeminiOptions {
  text: string;
  profile?: ProfileId;
  model: string;
  fallbackModel?: string;
  apiKey: string;
  retryNudge: boolean;
  totalBudgetMs?: number;
  perAttemptTimeoutMs?: number;
  maxCalls?: number;
  retryDelaysMs?: readonly number[];
  fetchFn?: typeof fetch;
  sleepFn?: (ms: number) => Promise<void>;
  nowFn?: () => number;
}

export interface CallGeminiResult {
  rawOutput: unknown;
  model: string;
  callsMade: number;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTimeoutError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.name === "TimeoutError" ||
    err.name === "AbortError" ||
    err.message.toLowerCase().includes("timed out")
  );
}

function isSafetyBlocked(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") return false;
  const promptFeedback = (payload as { promptFeedback?: { blockReason?: unknown } })
    .promptFeedback;
  if (typeof promptFeedback?.blockReason === "string" && promptFeedback.blockReason.length > 0) {
    return true;
  }
  const candidates = (payload as { candidates?: unknown[] }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return false;
  const finishReason = (candidates[0] as { finishReason?: unknown }).finishReason;
  return finishReason === "SAFETY" || finishReason === "PROHIBITED_CONTENT";
}

function extractCandidateText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const candidates = (payload as { candidates?: unknown[] }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const content = (candidates[0] as { content?: { parts?: unknown[] } }).content;
  const parts = content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) return null;
  const text = (parts[0] as { text?: unknown }).text;
  return typeof text === "string" ? text : null;
}

class RetryableUpstreamError extends Error {
  readonly status: number;
  readonly code: GeminiErrorCode;

  constructor(status: number, code: GeminiErrorCode, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function attemptSingleModelCall(params: {
  text: string;
  profile?: ProfileId;
  model: string;
  apiKey: string;
  retryNudge: boolean;
  timeoutMs: number;
  fetchFn: typeof fetch;
}): Promise<unknown> {
  const { text, profile, model, apiKey, retryNudge, timeoutMs, fetchFn } = params;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeoutTimer = setTimeout(() => {
    controller.abort(new DOMException("Request timed out", "TimeoutError"));
  }, timeoutMs);

  let res: Response;
  try {
    res = await fetchFn(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildTriageSystemPrompt(profile) }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: buildTriageUserPrompt(text, retryNudge) }],
          },
        ],
        generationConfig: {
          temperature: GEMINI_TEMPERATURE,
          maxOutputTokens: 4096,
          thinkingConfig: {
            thinkingLevel: "LOW",
          },
          responseMimeType: "application/json",
          responseSchema: GEMINI_TRIAGE_RESPONSE_SCHEMA,
        },
      }),
    });
  } catch (err) {
    if (isTimeoutError(err)) {
      throw new RetryableUpstreamError(504, "TIMEOUT", BUSY_ERROR_MESSAGE);
    }
    throw new RetryableUpstreamError(502, "MODEL_ERROR", BUSY_ERROR_MESSAGE);
  } finally {
    clearTimeout(timeoutTimer);
  }

  if (res.status === 429) {
    throw new RetryableUpstreamError(429, "RATE_LIMITED", BUSY_ERROR_MESSAGE);
  }

  if (res.status === 503) {
    throw new RetryableUpstreamError(502, "MODEL_ERROR", BUSY_ERROR_MESSAGE);
  }

  if (res.status === 408 || res.status === 504) {
    throw new RetryableUpstreamError(504, "TIMEOUT", BUSY_ERROR_MESSAGE);
  }

  if (!res.ok) {
    throw new GeminiUpstreamError(
      502,
      "MODEL_ERROR",
      `AI service returned an error (status ${res.status}).`
    );
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new GeminiUpstreamError(
      502,
      "MODEL_ERROR",
      "Received an unreadable response from the AI service."
    );
  }

  if (isSafetyBlocked(data)) {
    throw new GeminiUpstreamError(
      400,
      "MODEL_ERROR",
      "This inquiry could not be processed by the AI safety filter. Please rephrase and try again."
    );
  }

  const rawText = extractCandidateText(data);
  if (!rawText) {
    throw new GeminiUpstreamError(
      502,
      "MODEL_ERROR",
      "The AI service returned an empty response."
    );
  }

  const cleaned = rawText.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
  return JSON.parse(cleaned);
}

/**
 * Calls Gemini with 1 short-backoff retry (1s) for transient 503, 429, timeout, and network errors
 * within the total time budget, then fails over immediately to `fallbackModel` if the primary model fails.
 */
export async function callGeminiWithRetryAndFallback(
  options: CallGeminiOptions
): Promise<CallGeminiResult> {
  const {
    text,
    profile,
    model,
    fallbackModel,
    apiKey,
    retryNudge,
    totalBudgetMs = TOTAL_TRIAGE_BUDGET_MS,
    perAttemptTimeoutMs = PER_ATTEMPT_TIMEOUT_MS,
    maxCalls = MAX_UPSTREAM_CALLS_PER_REQUEST,
    retryDelaysMs = UPSTREAM_RETRY_DELAYS_MS,
    fetchFn = fetch,
    sleepFn = defaultSleep,
    nowFn = Date.now,
  } = options;

  const deadline = nowFn() + totalBudgetMs;
  let lastTransientError: RetryableUpstreamError | null = null;
  let callsMade = 0;

  for (let retryIndex = 0; retryIndex <= retryDelaysMs.length; retryIndex++) {
    if (callsMade >= maxCalls) {
      break;
    }
    const remaining = deadline - nowFn();
    if (remaining <= 0) {
      throw new GeminiUpstreamError(
        504,
        "TIMEOUT",
        "The AI service took too long to respond. Please try again."
      );
    }

    callsMade++;
    try {
      const rawOutput = await attemptSingleModelCall({
        text,
        profile,
        model,
        apiKey,
        retryNudge,
        timeoutMs: Math.min(perAttemptTimeoutMs, remaining),
        fetchFn,
      });
      return { rawOutput, model, callsMade };
    } catch (err) {
      if (!(err instanceof RetryableUpstreamError)) {
        throw err;
      }
      lastTransientError = err;

      if (retryIndex < retryDelaysMs.length && callsMade < maxCalls) {
        const delayMs = retryDelaysMs[retryIndex];
        const remainingAfterAttempt = deadline - nowFn();
        if (remainingAfterAttempt <= delayMs) {
          break;
        }
        await sleepFn(delayMs);
      }
    }
  }

  const trimmedFallback = fallbackModel?.trim();
  if (trimmedFallback && trimmedFallback !== model && callsMade < maxCalls) {
    const remaining = deadline - nowFn();
    if (remaining > 500) {
      callsMade++;
      try {
        const rawOutput = await attemptSingleModelCall({
          text,
          profile,
          model: trimmedFallback,
          apiKey,
          retryNudge,
          timeoutMs: Math.min(perAttemptTimeoutMs, remaining),
          fetchFn,
        });
        return { rawOutput, model: trimmedFallback, callsMade };
      } catch (err) {
        if (err instanceof RetryableUpstreamError) {
          lastTransientError = err;
        } else {
          throw err;
        }
      }
    }
  }

  if (lastTransientError) {
    throw new GeminiUpstreamError(
      lastTransientError.status,
      lastTransientError.code,
      BUSY_ERROR_MESSAGE
    );
  }

  throw new GeminiUpstreamError(502, "MODEL_ERROR", BUSY_ERROR_MESSAGE);
}
