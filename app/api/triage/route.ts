import { NextResponse } from "next/server";
import { DEFAULT_GEMINI_MODEL, GEMINI_TEMPERATURE } from "@/lib/constants";
import {
  buildTriageUserPrompt,
  GEMINI_TRIAGE_RESPONSE_SCHEMA,
  TRIAGE_SYSTEM_PROMPT,
} from "@/lib/prompt";
import { TriageRequestSchema, TriageResponseSchema } from "@/lib/schema";

export const maxDuration = 60;

const GEMINI_TIMEOUT_MS = 45_000;

type ApiErrorCode = "INVALID_INPUT" | "RATE_LIMITED" | "MODEL_ERROR" | "TIMEOUT";

class TriageRouteError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ApiErrorCode,
    message: string
  ) {
    super(message);
  }
}

function errorResponse(status: number, code: ApiErrorCode, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

function isTimeoutError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.name === "TimeoutError" ||
    err.name === "AbortError" ||
    err.message.toLowerCase().includes("timed out")
  );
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

async function callGemini(
  text: string,
  model: string,
  apiKey: string,
  retryNudge: boolean
): Promise<unknown> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: TRIAGE_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: buildTriageUserPrompt(text, retryNudge) }],
          },
        ],
        generationConfig: {
          temperature: GEMINI_TEMPERATURE,
          maxOutputTokens: 2048,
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
      throw new TriageRouteError(
        504,
        "TIMEOUT",
        "The AI service took too long to respond. Please try again."
      );
    }
    throw new TriageRouteError(
      502,
      "MODEL_ERROR",
      "Could not reach the AI service. Please try again."
    );
  }

  if (res.status === 429) {
    throw new TriageRouteError(
      429,
      "RATE_LIMITED",
      "Too many requests right now. Please wait a moment and try again."
    );
  }

  if (res.status === 408 || res.status === 504) {
    throw new TriageRouteError(
      504,
      "TIMEOUT",
      "The AI service timed out. Please try again."
    );
  }

  if (!res.ok) {
    throw new TriageRouteError(
      502,
      "MODEL_ERROR",
      `AI service returned an error (status ${res.status}).`
    );
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new TriageRouteError(
      502,
      "MODEL_ERROR",
      "Received an unreadable response from the AI service."
    );
  }

  const rawText = extractCandidateText(data);
  if (!rawText) {
    throw new TriageRouteError(
      502,
      "MODEL_ERROR",
      "The AI service returned an empty response."
    );
  }

  const cleaned = rawText.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
  return JSON.parse(cleaned);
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
  const { text } = parsedRequest.data;
  const startedAt = Date.now();

  for (let attempt = 0; attempt < 2; attempt++) {
    const retryNudge = attempt === 1;
    try {
      const rawOutput = await callGemini(text, model, apiKey, retryNudge);
      const candidate = {
        ...(typeof rawOutput === "object" && rawOutput !== null ? rawOutput : {}),
        meta: {
          demoted: 0,
          dropped: 0,
          model,
          latencyMs: Date.now() - startedAt,
        },
      };

      const validated = TriageResponseSchema.safeParse(candidate);
      if (validated.success) {
        return NextResponse.json(validated.data, { status: 200 });
      }

      if (attempt === 1) {
        return errorResponse(
          502,
          "MODEL_ERROR",
          "AI output did not match the expected triage schema."
        );
      }
    } catch (err) {
      if (err instanceof TriageRouteError) {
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
