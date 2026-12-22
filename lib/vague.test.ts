import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Brief, Item } from "./schema";
import { applyVagueWordGuard } from "./vague";
import { verifyTriageOutput } from "./verify";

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

  it("keeps concrete facts confirmed in 'modern 5-page Shopify site' and adds a separate Unclear item for 'modern'", () => {
    const rawText = "We need a modern 5-page Shopify site.";
    const items: Item[] = [
      {
        id: "i1",
        category: "deliverables",
        status: "confirmed",
        label: "Storefront",
        quote: "modern 5-page Shopify site",
        value: "5-page Shopify site",
        reason: null,
        source: "llm",
      },
    ];
    const brief: Brief = {
      projectSummary: "5-page Shopify site.",
      fields: [
        {
          key: "deliverables",
          label: "Deliverables",
          value: "5-page Shopify site",
          itemIds: ["i1"],
        },
      ],
    };

    const verified = verifyTriageOutput(rawText, items, brief);
    const deliverables = verified.items.find((i) => i.id === "i1");
    assert.ok(deliverables);
    assert.equal(deliverables.status, "confirmed");
    assert.equal(deliverables.value, "5-page Shopify site");
    assert.equal(verified.brief.fields[0].value, "5-page Shopify site");

    const vagueDesign = verified.items.find(
      (i) => i.status === "unclear" && i.quote?.toLowerCase() === "modern"
    );
    assert.ok(vagueDesign);
    assert.equal(vagueDesign.source, "lexicon");
  });

  it("preserves concrete deliverable nouns in 'modern website for my bakery' while flagging 'modern'", () => {
    const rawText = "Need a modern website for my bakery ASAP";
    const items: Item[] = [
      {
        id: "i1",
        category: "deliverables",
        status: "confirmed",
        label: "Website for bakery",
        quote: "modern website for my bakery",
        value: "Website for bakery",
        reason: null,
        source: "llm",
      },
    ];

    const result = applyVagueWordGuard(items, rawText);
    assert.equal(result[0].status, "confirmed");
    assert.equal(result[0].value, "Website for bakery");

    const unclearQuotes = result
      .filter((i) => i.status === "unclear")
      .map((i) => i.quote?.toLowerCase());
    assert.ok(unclearQuotes.includes("modern"));
    assert.ok(unclearQuotes.includes("asap"));
  });
});
