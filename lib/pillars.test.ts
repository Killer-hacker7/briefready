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
});
