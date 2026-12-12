import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyPillarBackstop, dedupeItemsByCategory } from "./pillars";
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

describe("dedupeItemsByCategory", () => {
  it("merges two LLM Missing cards for the same category and combines differing reason text", () => {
    const items: Item[] = [
      {
        id: "i1",
        category: "hosting",
        status: "missing",
        label: "Hosting provider",
        quote: null,
        value: null,
        reason: "No hosting provider was specified.",
        source: "llm",
      },
      {
        id: "i2",
        category: "hosting",
        status: "missing",
        label: "Domain registration",
        quote: null,
        value: null,
        reason: "Domain registrar is also unknown.",
        source: "llm",
      },
    ];

    const result = dedupeItemsByCategory(items);
    assert.equal(result.length, 1);
    assert.equal(result[0].category, "hosting");
    assert.equal(result[0].status, "missing");
    assert.equal(
      result[0].reason,
      "No hosting provider was specified. Domain registrar is also unknown."
    );
  });

  it("keeps LLM Unclear card with source quote over backstop Missing card", () => {
    const items: Item[] = [
      {
        id: "i1",
        category: "timeline",
        status: "unclear",
        label: "Launch urgency",
        quote: "ASAP",
        value: null,
        reason: "ASAP is not a calendar date.",
        source: "llm",
      },
      {
        id: "pillar-1",
        category: "timeline",
        status: "missing",
        label: "Deadline",
        quote: null,
        value: null,
        reason: "No specific launch date or deadline was provided.",
        source: "pillar",
      },
    ];

    const result = dedupeItemsByCategory(items);
    assert.equal(result.length, 1);
    assert.equal(result[0].id, "i1");
    assert.equal(result[0].status, "unclear");
    assert.equal(result[0].quote, "ASAP");
    assert.equal(
      result[0].reason,
      "ASAP is not a calendar date. No specific launch date or deadline was provided."
    );
  });

  it("handles Confirmed + Missing for the same category: keeps Confirmed when only it has a quote, keeps Missing/Unclear when both have quotes", () => {
    const confirmedWithQuoteOnly: Item[] = [
      {
        id: "i1",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "approved budget is $4,500",
        value: "$4,500",
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "budget",
        status: "missing",
        label: "Budget",
        quote: null,
        value: null,
        reason: "No budget mentioned.",
        source: "llm",
      },
    ];

    const keptConfirmed = dedupeItemsByCategory(confirmedWithQuoteOnly);
    assert.equal(keptConfirmed.length, 1);
    assert.equal(keptConfirmed[0].status, "confirmed");
    assert.equal(keptConfirmed[0].value, "$4,500");

    const conflictingWithQuotes: Item[] = [
      {
        id: "i1",
        category: "timeline",
        status: "confirmed",
        label: "Launch date",
        quote: "live by March 10",
        value: "March 10",
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "timeline",
        status: "unclear",
        label: "Launch date conflict",
        quote: "moved the promo campaign up",
        value: null,
        reason: "Conflicting launch dates mentioned.",
        source: "llm",
      },
    ];

    const keptBlocker = dedupeItemsByCategory(conflictingWithQuotes);
    assert.equal(keptBlocker.length, 1);
    assert.equal(keptBlocker[0].status, "unclear");
    assert.equal(keptBlocker[0].id, "i2");
  });
});
