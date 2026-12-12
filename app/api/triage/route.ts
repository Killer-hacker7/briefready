import { NextResponse } from "next/server";
import { DEFAULT_GEMINI_MODEL } from "@/lib/constants";
import {
  callGeminiWithRetryAndFallback,
  DEFAULT_FALLBACK_GEMINI_MODEL,
  GeminiUpstreamError,
  MAX_UPSTREAM_CALLS_PER_REQUEST,
  TOTAL_TRIAGE_BUDGET_MS,
  type GeminiErrorCode,
} from "@/lib/gemini";
import { buildQuestionsAndEmail } from "@/lib/questions";
import { getClientIp, triageRateLimiter } from "@/lib/rate-limit";
import { TriageRequestSchema, TriageResponseSchema } from "@/lib/schema";
import { verifyTriageOutput } from "@/lib/verify";

export const maxDuration = 60;

const MAX_REQUEST_BYTES = 32 * 1024;

type ApiErrorCode = "INVALID_INPUT" | GeminiErrorCode;

function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  headers?: HeadersInit
) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

export async function POST(req: Request) {
  const clientIp = getClientIp(req);
  const rateLimit = triageRateLimiter.check(clientIp);
  if (!rateLimit.allowed) {
    return errorResponse(
      429,
      "RATE_LIMITED",
      `Too many requests, wait ${rateLimit.retryAfterSeconds} seconds`,
      { "Retry-After": String(rateLimit.retryAfterSeconds) }
    );
  }

  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return errorResponse(
      415,
      "INVALID_INPUT",
      "Content-Type must be application/json."
    );
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return errorResponse(
      413,
      "INVALID_INPUT",
      "Request payload is too large."
    );
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return errorResponse(400, "INVALID_INPUT", "Unable to read request body.");
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_REQUEST_BYTES) {
    return errorResponse(
      413,
      "INVALID_INPUT",
      "Request payload is too large."
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return errorResponse(400, "INVALID_INPUT", "Request body must be valid JSON.");
  }

  const parsedRequest = TriageRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    const firstMessage =
      parsedRequest.error.issues[0]?.message ?? "Invalid request input.";
    return errorResponse(400, "INVALID_INPUT", firstMessage);
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return errorResponse(
      502,
      "MODEL_ERROR",
      "Server is missing a configured GEMINI_API_KEY."
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const fallbackModel =
    process.env.GEMINI_FALLBACK_MODEL?.trim() || DEFAULT_FALLBACK_GEMINI_MODEL;
  const { text, profile } = parsedRequest.data;
  const startedAt = Date.now();
  const deadline = startedAt + TOTAL_TRIAGE_BUDGET_MS;
  let remainingCalls = MAX_UPSTREAM_CALLS_PER_REQUEST;

  for (let attempt = 0; attempt < 2; attempt++) {
    if (remainingCalls <= 0) {
      return errorResponse(
        502,
        "MODEL_ERROR",
        "AI output did not match the expected triage schema. Please try again."
      );
    }

    const remainingBudgetMs = deadline - Date.now();
    if (remainingBudgetMs <= 0) {
      return errorResponse(
        504,
        "TIMEOUT",
        "The AI service took too long to respond. Please try again."
      );
    }

    const retryNudge = attempt === 1;
    try {
      const { rawOutput, model: usedModel, callsMade } =
        await callGeminiWithRetryAndFallback({
          text,
          profile,
          model,
          fallbackModel,
          apiKey,
          retryNudge,
          totalBudgetMs: remainingBudgetMs,
          maxCalls: remainingCalls,
        });
      remainingCalls -= callsMade;

      const candidate = {
        ...(typeof rawOutput === "object" && rawOutput !== null ? rawOutput : {}),
        meta: {
          demoted: 0,
          dropped: 0,
          model: usedModel,
          latencyMs: Date.now() - startedAt,
        },
      };

      const validated = TriageResponseSchema.safeParse(candidate);
      if (validated.success) {
        const verified = verifyTriageOutput(
          text,
          validated.data.items,
          validated.data.brief,
          profile,
          validated.data.checklist
        );
        const { clientQuestions, emailDraft } = buildQuestionsAndEmail(
          verified.items,
          verified.brief,
          text
        );

        return NextResponse.json(
          {
            ...validated.data,
            items: verified.items,
            brief: verified.brief,
            checklist: verified.checklist,
            clientQuestions,
            emailDraft,
            meta: {
              ...validated.data.meta,
              demoted: verified.demoted,
              dropped: verified.dropped,
            },
          },
          { status: 200 }
        );
      }

      if (attempt === 1) {
        return errorResponse(
          502,
          "MODEL_ERROR",
          "AI output did not match the expected triage schema."
        );
      }
    } catch (err) {
      if (err instanceof GeminiUpstreamError) {
        return errorResponse(err.status, err.code, err.message);
      }
      // JSON.parse error or unexpected parse failure: allow one retry with nudge
      if (attempt === 1) {
        return errorResponse(
          502,
          "MODEL_ERROR",
          "AI output was not valid JSON."
        );
      }
    }
  }

  return errorResponse(502, "MODEL_ERROR", "Unable to process triage request.");
}
