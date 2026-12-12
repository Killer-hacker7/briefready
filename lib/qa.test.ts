import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_INPUT_CHARS } from "./constants";
import {
  BUSY_ERROR_MESSAGE,
  callGeminiWithRetryAndFallback,
  DEFAULT_FALLBACK_GEMINI_MODEL,
  GeminiUpstreamError,
} from "./gemini";
import { TriageRequestSchema, type Item } from "./schema";
import {
  createEmptyWorkspacePayload,
  loadMultiBriefStore,
  saveMultiBriefStore,
  createInitialBriefStore,
} from "./storage";
import { verifyTriageOutput } from "./verify";

describe("final QA edge-case suite (lib/qa.test.ts)", () => {
  it("rejects empty and whitespace-only input in TriageRequestSchema", () => {
    const emptyRes = TriageRequestSchema.safeParse({ text: "" });
    assert.equal(emptyRes.success, false);

    const whitespaceRes = TriageRequestSchema.safeParse({ text: "   \n\t  " });
    assert.equal(whitespaceRes.success, false);
  });

  it("blocks over-5,000-char input in TriageRequestSchema", () => {
    const atLimit = TriageRequestSchema.safeParse({
      text: "a".repeat(MAX_INPUT_CHARS),
    });
    assert.equal(atLimit.success, true);

    const overLimit = TriageRequestSchema.safeParse({
      text: "a".repeat(MAX_INPUT_CHARS + 1),
    });
    assert.equal(overLimit.success, false);
  });

  it("preserves verified quotes and offsets for CSV/table-like input", () => {
    const rawTable = [
      "| Section | Requirement | Status |",
      "|---|---|---|",
      "| Hero | Product headline + CTA | Needed |",
      "| Pricing | 3-tier comparison table | Needed |",
    ].join("\n");

    const items: Item[] = [
      {
        id: "i1",
        category: "deliverables",
        status: "confirmed",
        label: "Pricing table",
        quote: "3-tier comparison table",
        value: "3-tier comparison table",
        reason: null,
        source: "llm",
      },
    ];

    const result = verifyTriageOutput(rawTable, items, {
      projectSummary: "Product launch site.",
      fields: [
        {
          key: "deliverables",
          label: "Deliverables",
          value: "3-tier comparison table",
          itemIds: ["i1"],
        },
      ],
    });

    const verifiedItem = result.items.find((i) => i.id === "i1");
    assert.ok(verifiedItem);
    assert.equal(verifiedItem.status, "confirmed");
    assert.equal(
      rawTable.slice(verifiedItem.quoteStart, verifiedItem.quoteEnd),
      "3-tier comparison table"
    );
  });

  it("handles pasted emoji and non-English text with accurate offsets", () => {
    const raw =
      "🚀 Hola! Necesitamos una página web moderna para café con presupuesto ₹45,000.";
    const items: Item[] = [
      {
        id: "i1",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "₹45,000",
        value: "₹45,000",
        reason: null,
        source: "llm",
      },
    ];

    const result = verifyTriageOutput(raw, items, {
      projectSummary: "Café website.",
      fields: [{ key: "budget", label: "Budget", value: "₹45,000", itemIds: ["i1"] }],
    });

    const budgetItem = result.items.find((i) => i.id === "i1");
    assert.ok(budgetItem);
    assert.equal(budgetItem.status, "confirmed");
    assert.equal(raw.slice(budgetItem.quoteStart, budgetItem.quoteEnd), "₹45,000");
    assert.equal(result.brief.fields[0].value, "₹45,000");
  });

  it("surfaces busy/offline error cleanly when fetch fails repeatedly", async () => {
    const offlineFetch: typeof fetch = async () => {
      throw new TypeError("Failed to fetch");
    };

    await assert.rejects(
      () =>
        callGeminiWithRetryAndFallback({
          text: "Need a website",
          model: "gemini-3.5-flash-lite",
          fallbackModel: DEFAULT_FALLBACK_GEMINI_MODEL,
          apiKey: "test-key",
          retryNudge: false,
          fetchFn: offlineFetch,
          sleepFn: async () => {},
          nowFn: () => 1_000_000,
        }),
      (err: unknown) => {
        assert.ok(err instanceof GeminiUpstreamError);
        assert.equal(err.message, BUSY_ERROR_MESSAGE);
        return true;
      }
    );
  });

  it("keeps working normally when localStorage is disabled", () => {
    const store = createInitialBriefStore(1000);
    assert.equal(loadMultiBriefStore(null), null);
    assert.deepEqual(saveMultiBriefStore(store, null), { ok: true });
    assert.equal(createEmptyWorkspacePayload().inputText, "");
  });
});
