import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyPillarBackstop } from "./pillars";
import type { Item } from "./schema";

describe("applyPillarBackstop (step 6)", () => {
  it("adds a Missing deadline item (source 'pillar') when nothing covers deadline", () => {
    const items: Item[] = [
      {
        id: "i1",
        category: "assets",
        status: "confirmed",
        label: "Assets",
        quote: "we have logo and photos",
        value: "Client provides logo and photos",
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "hosting",
        status: "confirmed",
        label: "Hosting",
        quote: "hosted on Vercel",
        value: "Vercel hosting",
        reason: null,
        source: "llm",
      },
      {
        id: "i3",
        category: "architecture",
        status: "confirmed",
        label: "Stack",
        quote: "built with Next.js",
        value: "Next.js site",
        reason: null,
        source: "llm",
      },
    ];

    const result = applyPillarBackstop(items);
    const pillarItems = result.filter((i) => i.source === "pillar");

    assert.equal(pillarItems.length, 1);
    assert.equal(pillarItems[0].category, "timeline");
    assert.equal(pillarItems[0].status, "missing");
    assert.equal(pillarItems[0].label, "Deadline");
    assert.equal(pillarItems[0].quote, null);
    assert.equal(pillarItems[0].value, null);
  });

  it("adds no pillar items when a message covers all four pillars", () => {
    const items: Item[] = [
      {
        id: "i1",
        category: "timeline",
        status: "confirmed",
        label: "Launch date",
        quote: "live by Jan 20",
        value: "January 20",
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "assets",
        status: "confirmed",
        label: "Assets",
        quote: "we have copy and photos",
        value: "Client provides copy and photos",
        reason: null,
        source: "llm",
      },
      {
        id: "i3",
        category: "hosting",
        status: "confirmed",
        label: "Domain and hosting",
        quote: "domain on Namecheap, host on Vercel",
        value: "Namecheap domain + Vercel hosting",
        reason: null,
        source: "llm",
      },
      {
        id: "i4",
        category: "integrations",
        status: "confirmed",
        label: "Booking + Stripe",
        quote: "Shopify with Stripe",
        value: "Shopify + Stripe integration",
        reason: null,
        source: "llm",
      },
    ];

    const result = applyPillarBackstop(items);
    const pillarItems = result.filter((i) => i.source === "pillar");

    assert.equal(pillarItems.length, 0);
    assert.equal(result.length, 4);
  });

  it("does not add duplicate pillar items when missing or unclear items already cover that category", () => {
    const items: Item[] = [
      {
        id: "i1",
        category: "timeline",
        status: "unclear",
        label: "Launch urgency",
        quote: "ASAP",
        value: null,
        reason: "ASAP is not a calendar date",
        source: "llm",
      },
      {
        id: "i2",
        category: "hosting",
        status: "missing",
        label: "Hosting and Domain",
        quote: null,
        value: null,
        reason: "No hosting mentioned",
        source: "llm",
      },
    ];

    const result = applyPillarBackstop(items);
    const pillarItems = result.filter((i) => i.source === "pillar");

    assert.deepEqual(
      pillarItems.map((i) => i.category),
      ["assets", "architecture"]
    );
  });

  it("only matches pillar keywords on confirmed items, not unclear or missing items", () => {
    const items: Item[] = [
      {
        id: "i1",
        category: "other",
        status: "unclear",
        label: "Hosting note",
        quote: "hosting later",
        value: null,
        reason: "Not decided",
        source: "llm",
      },
    ];

    const result = applyPillarBackstop(items);
    const pillarCategories = result
      .filter((i) => i.source === "pillar")
      .map((i) => i.category);

    assert.ok(pillarCategories.includes("hosting"));
  });
});
