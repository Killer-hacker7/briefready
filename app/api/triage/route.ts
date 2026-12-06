import { NextResponse } from "next/server";
import { DEFAULT_GEMINI_MODEL } from "@/lib/constants";
import {
  callGeminiWithRetryAndFallback,
  DEFAULT_FALLBACK_GEMINI_MODEL,
  GeminiUpstreamError,
  type GeminiErrorCode,
} from "@/lib/gemini";
import { TriageRequestSchema, TriageResponseSchema } from "@/lib/schema";
import { verifyTriageOutput } from "@/lib/verify";

export const maxDuration = 60;

type ApiErrorCode = "INVALID_INPUT" | GeminiErrorCode;

function errorResponse(status: number, code: ApiErrorCode, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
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
  const { text } = parsedRequest.data;
  const startedAt = Date.now();

  for (let attempt = 0; attempt < 2; attempt++) {
    const retryNudge = attempt === 1;
    try {
      const { rawOutput, model: usedModel } = await callGeminiWithRetryAndFallback({
        text,
        model,
        fallbackModel,
        apiKey,
        retryNudge,
      });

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
          validated.data.brief
        );
        return NextResponse.json(
          {
            ...validated.data,
            items: verified.items,
            brief: verified.brief,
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
