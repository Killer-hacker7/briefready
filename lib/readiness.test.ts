import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeReadiness, findMatchingBriefField } from "./readiness";
import type { Brief, Item } from "./schema";

describe("computeReadiness", () => {
  it("computes 0% when all fields are TBC and scales up as fields are resolved", () => {
    const emptyBrief: Pick<Brief, "fields"> = {
      fields: [
        { key: "deliverables", label: "Deliverables", value: "TBC", itemIds: [] },
        { key: "timeline", label: "Timeline", value: "TBC", itemIds: [] },
        { key: "hosting", label: "Hosting", value: "TBC", itemIds: [] },
        { key: "budget", label: "Budget", value: "TBC", itemIds: [] },
      ],
    };

    const zero = computeReadiness(emptyBrief);
    assert.equal(zero.score, 0);
    assert.equal(zero.tier, "not-ready");
    assert.equal(zero.resolvedCount, 0);
    assert.equal(zero.totalCount, 4);

    const half = computeReadiness({
      fields: [
        { key: "deliverables", label: "Deliverables", value: "5-page site", itemIds: [] },
        { key: "timeline", label: "Timeline", value: "1 month", itemIds: [] },
        { key: "hosting", label: "Hosting", value: "TBC", itemIds: [] },
        { key: "budget", label: "Budget", value: "TBC", itemIds: [] },
      ],
    });
    assert.equal(half.score, 50);
    assert.equal(half.tier, "needs-clarification");

    const ready = computeReadiness({
      fields: [
        { key: "deliverables", label: "Deliverables", value: "5-page site", itemIds: [] },
        { key: "timeline", label: "Timeline", value: "1 month", itemIds: [] },
        { key: "hosting", label: "Hosting", value: "Cloudflare", itemIds: [] },
        { key: "budget", label: "Budget", value: "$2,000", itemIds: [] },
      ],
    });
    assert.equal(ready.score, 100);
    assert.equal(ready.tier, "ready");
    assert.equal(ready.label, "Ready to quote");
  });
});

describe("findMatchingBriefField", () => {
  it("matches by itemId first and falls back to category keyword matching", () => {
    const brief: Pick<Brief, "fields"> = {
      fields: [
        { key: "deliverables", label: "Deliverables", value: "TBC", itemIds: ["i1"] },
        { key: "timeline", label: "Target Timeline", value: "TBC", itemIds: [] },
      ],
    };
    const items: Item[] = [
      {
        id: "i1",
        category: "deliverables",
        status: "missing",
        label: "Scope",
        quote: null,
        value: null,
        reason: null,
        source: "pillar",
      },
      {
        id: "i2",
        category: "timeline",
        status: "unclear",
        label: "Launch urgency",
        quote: "ASAP",
        value: null,
        reason: null,
        source: "lexicon",
      },
    ];

    assert.equal(findMatchingBriefField(brief, { itemId: "i1" }, items)?.key, "deliverables");
    assert.equal(findMatchingBriefField(brief, { itemId: "i2" }, items)?.key, "timeline");
  });
});
