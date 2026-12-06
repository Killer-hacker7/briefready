import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Item } from "./schema";
import { applyVagueWordGuard } from "./vague";

describe("applyVagueWordGuard (step 5)", () => {
  it("flags 'modern' and 'ASAP': downgrades confirmed items and adds lexicon items when uncovered", () => {
    const rawText =
      "We need a modern website for our dental clinic, delivered ASAP.";
    const items: Item[] = [
      {
        id: "i1",
        category: "design",
        status: "confirmed",
        label: "Website design",
        quote: "modern website",
        value: "Modern website design",
        reason: null,
        source: "llm",
      },
    ];

    const result = applyVagueWordGuard(items, rawText);

    assert.equal(result.length, 2);

    // "modern" in confirmed item i1 is downgraded to unclear
    assert.equal(result[0].id, "i1");
    assert.equal(result[0].status, "unclear");
    assert.equal(result[0].value, null);
    assert.ok(result[0].reason?.includes("modern"));

    // "ASAP" in rawText was not covered, so added with source "lexicon"
    assert.equal(result[1].status, "unclear");
    assert.equal(result[1].quote, "ASAP");
    assert.equal(result[1].value, null);
    assert.equal(result[1].source, "lexicon");
    assert.ok(result[1].reason?.includes("ASAP"));
  });

  it("does not duplicate an unclear item if the model already flagged the vague word", () => {
    const rawText = "Looking for a clean, simple site soon.";
    const items: Item[] = [
      {
        id: "i1",
        category: "design",
        status: "unclear",
        label: "Style",
        quote: "clean",
        value: null,
        reason: "Subjective wording",
        source: "llm",
      },
    ];

    const result = applyVagueWordGuard(items, rawText);

    const cleanItems = result.filter(
      (i) => i.quote?.toLowerCase() === "clean"
    );
    assert.equal(cleanItems.length, 1);

    const addedQuotes = result
      .filter((i) => i.source === "lexicon")
      .map((i) => i.quote?.toLowerCase());
    assert.deepEqual(addedQuotes.sort(), ["simple", "soon"]);
  });
});
