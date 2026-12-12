import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildEmailDraft } from "./questions";
import type { Brief, Item } from "./schema";
import {
  applyTbcDefaulting,
  attachQuoteOffsets,
  auditNumbersAndDates,
  normalizeText,
  verifyQuotes,
  verifyTriageOutput,
} from "./verify";

describe("trust pipeline verification (steps 3, 4, 7)", () => {
  it("normalises text by collapsing whitespace and lowercasing only", () => {
    assert.equal(normalizeText("  Hello   WORLD\n\tTest! "), "hello world test!");
  });

  it("handles a made-up quote: demotes failed confirmed to missing, drops failed unclear, and defaults brief field to TBC", () => {
    const rawText = "Hi! We need a landing page for our bakery in Austin.";
    const items: Item[] = [
      {
        id: "i1",
        category: "deliverables",
        status: "confirmed",
        label: "Landing page",
        quote: "landing page for our bakery",
        value: "Landing page for bakery",
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "timeline",
        status: "confirmed",
        label: "Deadline",
        quote: "launch by Friday", // made-up quote not in rawText
        value: "Friday",
        reason: null,
        source: "llm",
      },
      {
        id: "i3",
        category: "design",
        status: "unclear",
        label: "Style",
        quote: "super sleek", // made-up unclear quote not in rawText
        value: null,
        reason: "Subjective term",
        source: "llm",
      },
    ];
    const brief: Brief = {
      projectSummary: "Landing page for a bakery in Austin.",
      fields: [
        { key: "deliverables", label: "Deliverables", value: "Landing page", itemIds: ["i1"] },
        { key: "deadline", label: "Deadline", value: "Friday", itemIds: ["i2"] },
      ],
    };

    const result = verifyTriageOutput(rawText, items, brief);

    assert.equal(result.demoted, 1);
    assert.equal(result.dropped, 1);
    const llmItems = result.items.filter((item) => item.source === "llm");
    assert.equal(llmItems.length, 2);
    assert.equal(llmItems[0].status, "confirmed");
    assert.equal(llmItems[1].status, "missing");
    assert.equal(llmItems[1].quote, null);
    assert.equal(llmItems[1].value, null);
    assert.equal(result.brief.fields[0].value, "Landing page");
    assert.equal(result.brief.fields[1].value, "TBC");
  });

  it("handles an invented number or date: demotes confirmed item and sets brief field to TBC", () => {
    const rawText = "We need a portfolio website with a contact form.";
    const items: Item[] = [
      {
        id: "i1",
        category: "deliverables",
        status: "confirmed",
        label: "Page count",
        quote: "a portfolio website",
        value: "5-page portfolio website", // "5" is invented
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "timeline",
        status: "confirmed",
        label: "Deadline",
        quote: "contact form",
        value: "Launch by January", // "January" is invented
        reason: null,
        source: "llm",
      },
    ];
    const brief: Brief = {
      projectSummary: "Portfolio website.",
      fields: [
        { key: "deliverables", label: "Deliverables", value: "5-page portfolio", itemIds: ["i1"] },
        { key: "deadline", label: "Deadline", value: "January", itemIds: ["i2"] },
      ],
    };

    const result = verifyTriageOutput(rawText, items, brief);

    assert.equal(result.demoted, 2);
    assert.equal(result.dropped, 0);
    assert.equal(result.items[0].status, "missing");
    assert.equal(result.items[1].status, "missing");
    assert.equal(result.brief.fields[0].value, "TBC");
    assert.equal(result.brief.fields[1].value, "TBC");
  });

  it("passes a normal message with matching quotes (ignoring case/whitespace) and matching numbers", () => {
    const rawText = "Hi!   We need a 4-page Shopify store by January 20. Budget is $2,500.";
    const items: Item[] = [
      {
        id: "i1",
        category: "deliverables",
        status: "confirmed",
        label: "Shopify store",
        quote: "4-PAGE shopify   store", // matches after whitespace collapse + case-fold
        value: "4-page Shopify store",
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "timeline",
        status: "confirmed",
        label: "Deadline",
        quote: "January 20",
        value: "January 20",
        reason: null,
        source: "llm",
      },
      {
        id: "i3",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "$2,500",
        value: "$2,500",
        reason: null,
        source: "llm",
      },
      {
        id: "i4",
        category: "hosting",
        status: "missing",
        label: "Hosting",
        quote: null,
        value: null,
        reason: "Not mentioned",
        source: "llm",
      },
    ];
    const brief: Brief = {
      projectSummary: "4-page Shopify store due January 20 with $2,500 budget.",
      fields: [
        { key: "deliverables", label: "Deliverables", value: "4-page Shopify store", itemIds: ["i1"] },
        { key: "deadline", label: "Deadline", value: "January 20", itemIds: ["i2"] },
        { key: "budget", label: "Budget", value: "$2,500", itemIds: ["i3"] },
        { key: "hosting", label: "Hosting", value: "Shopify", itemIds: ["i4"] }, // no confirmed support -> TBC
      ],
    };

    const result = verifyTriageOutput(rawText, items, brief);

    assert.equal(result.demoted, 0);
    assert.equal(result.dropped, 0);
    assert.equal(result.items[0].status, "confirmed");
    assert.equal(result.items[1].status, "confirmed");
    assert.equal(result.items[2].status, "confirmed");
    assert.equal(result.items[3].status, "missing");
    assert.equal(result.brief.fields[0].value, "4-page Shopify store");
    assert.equal(result.brief.fields[1].value, "January 20");
    assert.equal(result.brief.fields[2].value, "$2,500");
    assert.equal(result.brief.fields[3].value, "TBC");
  });

  it("exposes verifyQuotes, auditNumbersAndDates, and applyTbcDefaulting as separate functions", () => {
    const raw = "Need a website.";
    const q = verifyQuotes(
      [
        {
          id: "i1",
          category: "deliverables",
          status: "confirmed",
          label: "Site",
          quote: "a website",
          value: "Website (3 pages)",
          reason: null,
          source: "llm",
        },
      ],
      raw
    );
    assert.equal(q.demoted, 0);

    const n = auditNumbersAndDates(q.items, raw);
    assert.equal(n.demoted, 1);
    assert.equal(n.items[0].status, "missing");

    const b = applyTbcDefaulting(
      {
        projectSummary: "Website.",
        fields: [{ key: "deliverables", label: "Deliverables", value: "3 pages", itemIds: ["i1"] }],
      },
      n.items
    );
    assert.equal(b.fields[0].value, "TBC");
  });

  it("rejects mismatched brief field numbers ('500' -> 'TBC') and keeps matching numbers ('$4,500' / '4500')", () => {
    const raw = "Our approved budget is $4,500.";
    const items: Item[] = [
      {
        id: "i1",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "budget is $4,500",
        value: "$4,500",
        reason: null,
        source: "llm",
      },
    ];

    const rejected = verifyTriageOutput(raw, items, {
      projectSummary: "Project with a budget.",
      fields: [
        { key: "budget", label: "Budget", value: "500", itemIds: ["i1"] },
      ],
    });
    assert.equal(rejected.brief.fields[0].value, "TBC");

    const keptFormatted = verifyTriageOutput(raw, items, {
      projectSummary: "Project with a $4,500 budget.",
      fields: [
        { key: "budget", label: "Budget", value: "$4,500", itemIds: ["i1"] },
      ],
    });
    assert.equal(keptFormatted.brief.fields[0].value, "$4,500");

    const keptUnformatted = verifyTriageOutput(raw, items, {
      projectSummary: "Project with a 4500 budget.",
      fields: [
        { key: "budget", label: "Budget", value: "4500", itemIds: ["i1"] },
      ],
    });
    assert.equal(keptUnformatted.brief.fields[0].value, "4500");
  });

  it("handles sample #7 ($4,500): turns cut-off '500' to 'TBC' and keeps '$4,500'", () => {
    const raw =
      "We need a 5-page Shopify storefront for our specialty tea brand featuring product collections, subscription checkout via Stripe, and a wholesale inquiry form. We already own the domain on Namecheap and will provide all product photography, logo files, and written copy. Our hard launch deadline is April 15, and our approved budget is $4,500.";
    const items: Item[] = [
      {
        id: "i1",
        category: "deliverables",
        status: "confirmed",
        label: "Storefront",
        quote: "5-page Shopify storefront",
        value: "5-page Shopify storefront",
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "assets",
        status: "confirmed",
        label: "Assets",
        quote: "provide all product photography, logo files, and written copy",
        value: "Client provides photography, logo, and copy",
        reason: null,
        source: "llm",
      },
      {
        id: "i3",
        category: "hosting",
        status: "confirmed",
        label: "Domain",
        quote: "own the domain on Namecheap",
        value: "Namecheap domain",
        reason: null,
        source: "llm",
      },
      {
        id: "i4",
        category: "timeline",
        status: "confirmed",
        label: "Deadline",
        quote: "hard launch deadline is April 15",
        value: "April 15",
        reason: null,
        source: "llm",
      },
      {
        id: "i5",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "approved budget is $4,500",
        value: "$4,500",
        reason: null,
        source: "llm",
      },
    ];

    const cutOff = verifyTriageOutput(raw, items, {
      projectSummary: "5-page Shopify storefront for specialty tea brand.",
      fields: [
        { key: "budget", label: "Budget", value: "500", itemIds: ["i5"] },
        { key: "deadline", label: "Deadline", value: "April 15", itemIds: ["i4"] },
      ],
    });
    assert.equal(cutOff.brief.fields[0].value, "TBC");
    assert.equal(cutOff.brief.fields[1].value, "April 15");

    const fullBudget = verifyTriageOutput(raw, items, {
      projectSummary: "5-page Shopify storefront for specialty tea brand.",
      fields: [
        { key: "budget", label: "Budget", value: "$4,500", itemIds: ["i5"] },
      ],
    });
    assert.equal(fullBudget.brief.fields[0].value, "$4,500");
  });

  it("audits numeric formats (₹45,000, 4.5k, $4.5k, 10%, 2 weeks, 1,200.50) and rejects mixed valid+invented numbers", () => {
    const raw =
      "Budget is ₹45,000 or $4.5k (4.5k), deposit 10%, timeline 2 weeks, setup fee 1,200.50.";
    const items: Item[] = [
      {
        id: "i1",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "Budget is ₹45,000 or $4.5k",
        value: "₹45,000",
        reason: null,
        source: "llm",
      },
    ];

    const valid = verifyTriageOutput(raw, items, {
      projectSummary: "Project brief.",
      fields: [
        { key: "inr", label: "INR", value: "₹45,000", itemIds: ["i1"] },
        { key: "short", label: "Short", value: "4.5k", itemIds: ["i1"] },
        { key: "usdShort", label: "USD Short", value: "$4.5k", itemIds: ["i1"] },
        { key: "pct", label: "Deposit", value: "10%", itemIds: ["i1"] },
        { key: "time", label: "Timeline", value: "2 weeks", itemIds: ["i1"] },
        { key: "dec", label: "Fee", value: "1,200.50", itemIds: ["i1"] },
      ],
    });
    assert.deepEqual(
      valid.brief.fields.map((f) => f.value),
      ["₹45,000", "4.5k", "$4.5k", "10%", "2 weeks", "1,200.50"]
    );

    const mixed = verifyTriageOutput(raw, items, {
      projectSummary: "Project brief.",
      fields: [
        {
          key: "mixed",
          label: "Mixed",
          value: "₹45,000 plus $500 extra",
          itemIds: ["i1"],
        },
      ],
    });
    assert.equal(mixed.brief.fields[0].value, "TBC");
  });
});

describe("attachQuoteOffsets", () => {
  it("resolves exact match offsets", () => {
    const raw = "We need a 5-page Shopify storefront by April 15.";
    const items: Item[] = [
      {
        id: "i1",
        category: "deliverables",
        status: "confirmed",
        label: "Storefront",
        quote: "5-page Shopify storefront",
        value: "5-page Shopify storefront",
        reason: null,
        source: "llm",
      },
    ];

    const [result] = attachQuoteOffsets(items, raw);
    assert.equal(result.quoteStart, 10);
    assert.equal(result.quoteEnd, 35);
    assert.equal(
      raw.slice(result.quoteStart, result.quoteEnd),
      "5-page Shopify storefront"
    );
  });

  it("resolves case/whitespace-insensitive match when quote has different whitespace", () => {
    const raw = "We need a   modern\n\tlanding   page for our clinic.";
    const items: Item[] = [
      {
        id: "i1",
        category: "design",
        status: "unclear",
        label: "Style",
        quote: "Modern landing page",
        value: null,
        reason: "Subjective term",
        source: "llm",
      },
    ];

    const [result] = attachQuoteOffsets(items, raw);
    assert.notEqual(result.quoteStart, undefined);
    assert.notEqual(result.quoteEnd, undefined);
    assert.equal(
      raw.slice(result.quoteStart, result.quoteEnd),
      "modern\n\tlanding   page"
    );
  });

  it("chooses the first unused occurrence when a phrase is repeated", () => {
    const raw = "Launch by April 15 is ideal, or at latest by April 15.";
    const items: Item[] = [
      {
        id: "i1",
        category: "timeline",
        status: "confirmed",
        label: "Target date",
        quote: "by April 15",
        value: "April 15",
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "other",
        status: "confirmed",
        label: "Hard cutoff",
        quote: "by April 15",
        value: "April 15",
        reason: null,
        source: "llm",
      },
    ];

    const [first, second] = attachQuoteOffsets(items, raw);
    assert.equal(first.quoteStart, 7);
    assert.equal(first.quoteEnd, 18);
    assert.equal(second.quoteStart, 42);
    assert.equal(second.quoteEnd, 53);
    assert.equal(raw.slice(first.quoteStart, first.quoteEnd), "by April 15");
    assert.equal(raw.slice(second.quoteStart, second.quoteEnd), "by April 15");
  });

  it("leaves quoteStart and quoteEnd undefined when quote is null or not found", () => {
    const raw = "We need a simple landing page.";
    const items: Item[] = [
      {
        id: "i1",
        category: "hosting",
        status: "missing",
        label: "Hosting",
        quote: null,
        value: null,
        reason: "No hosting mentioned.",
        source: "pillar",
      },
      {
        id: "i2",
        category: "budget",
        status: "unclear",
        label: "Budget",
        quote: "completely fabricated phrase nowhere in text",
        value: null,
        reason: "Unclear",
        source: "llm",
      },
    ];

    const [missingItem, unmatchedItem] = attachQuoteOffsets(items, raw);
    assert.equal(missingItem.quoteStart, undefined);
    assert.equal(missingItem.quoteEnd, undefined);
    assert.equal(unmatchedItem.quoteStart, undefined);
    assert.equal(unmatchedItem.quoteEnd, undefined);
    assert.equal(unmatchedItem.id, "i2");
  });

  it("resolves accurate UTF-16 offsets in unicode text", () => {
    const raw = "🚀 Hola! Queremos una página web moderna — budget ₹45,000.";
    const items: Item[] = [
      {
        id: "i1",
        category: "design",
        status: "unclear",
        label: "Modern",
        quote: "página web   moderna",
        value: null,
        reason: "Subjective term",
        source: "llm",
      },
      {
        id: "i2",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "₹45,000",
        value: "₹45,000",
        reason: null,
        source: "llm",
      },
    ];

    const [first, second] = attachQuoteOffsets(items, raw);
    assert.equal(
      raw.slice(first.quoteStart, first.quoteEnd),
      "página web moderna"
    );
    assert.equal(raw.slice(second.quoteStart, second.quoteEnd), "₹45,000");
  });
});

describe("unit-aware auditBriefNumbers", () => {
  it("blocks '10-page site' and '$10' when source only says '10% discount'", () => {
    const raw = "We offer a 10% discount on annual plans.";
    const items: Item[] = [
      {
        id: "i1",
        category: "budget",
        status: "confirmed",
        label: "Discount",
        quote: "10% discount",
        value: "10% discount",
        reason: null,
        source: "llm",
      },
    ];
    const brief: Brief = {
      projectSummary: "10-page site for $10 with 10% discount.",
      fields: [
        { key: "pages", label: "Pages", value: "10-page site", itemIds: ["i1"] },
        { key: "price", label: "Price", value: "$10", itemIds: ["i1"] },
        { key: "discount", label: "Discount", value: "10%", itemIds: ["i1"] },
      ],
    };
    const checklist = [
      {
        id: "c1",
        text: "Build 10-page site for $10 (10% discount)",
        owner: "builder" as const,
        done: false,
        itemIds: ["i1"],
      },
    ];

    const res = verifyTriageOutput(raw, items, brief, "general", checklist);
    assert.equal(res.brief.fields[0].value, "TBC");
    assert.equal(res.brief.fields[1].value, "TBC");
    assert.equal(res.brief.fields[2].value, "10%");
    assert.equal(res.brief.projectSummary.includes("10-page"), false);
    assert.equal(res.brief.projectSummary.includes("$10"), false);
    assert.equal(res.brief.projectSummary.includes("10%"), true);
    assert.equal(res.checklist[0].text.includes("10-page"), false);
    assert.equal(res.checklist[0].text.includes("$10"), false);
    assert.equal(res.checklist[0].text.includes("10%"), true);

    const email = buildEmailDraft(
      { projectSummary: "10-page site for $10" },
      [{ priority: 1, question: "Confirm 10-page scope?", itemId: "i1" }],
      raw
    );
    assert.equal(email.includes("10-page"), false);
    assert.equal(email.includes("$10"), false);
  });

  it("allows source '$4,500' to validate '$4,500', '4500', and '4.5k', and unit-less to validate unit-less", () => {
    const raw = "Approved budget is $4,500 and team size is 3.";
    const items: Item[] = [
      {
        id: "i1",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "budget is $4,500",
        value: "$4,500",
        reason: null,
        source: "llm",
      },
    ];

    const res = verifyTriageOutput(raw, items, {
      projectSummary: "Project with $4,500 budget and 3 stakeholders.",
      fields: [
        { key: "b1", label: "Formatted", value: "$4,500", itemIds: ["i1"] },
        { key: "b2", label: "Plain", value: "4500", itemIds: ["i1"] },
        { key: "b3", label: "Short", value: "4.5k", itemIds: ["i1"] },
        { key: "u1", label: "Unitless", value: "3", itemIds: ["i1"] },
      ],
    });
    assert.deepEqual(
      res.brief.fields.map((f) => f.value),
      ["$4,500", "4500", "4.5k", "3"]
    );
  });
});

describe("auditBriefNumbers on projectSummary and checklist", () => {
  it("replaces invented numbers, prices, dates, and page counts in projectSummary and checklist while keeping verified ones", () => {
    const raw = "We need a website for our bakery with a $4,500 budget.";
    const items: Item[] = [
      {
        id: "i1",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "$4,500 budget",
        value: "$4,500",
        reason: null,
        source: "llm",
      },
    ];
    const brief: Brief = {
      projectSummary: "10-page bakery website for $4,500 launching May 15.",
      fields: [{ key: "budget", label: "Budget", value: "$4,500", itemIds: ["i1"] }],
    };
    const checklist = [
      {
        id: "c1",
        text: "Build 10-page site by May 15 within $4,500 (not 500)",
        owner: "builder" as const,
        done: false,
        itemIds: ["i1"],
      },
    ];

    const res = verifyTriageOutput(raw, items, brief, "general", checklist);
    assert.equal(res.brief.projectSummary.includes("10-page"), false);
    assert.equal(res.brief.projectSummary.includes("May"), false);
    assert.equal(res.brief.projectSummary.includes("15"), false);
    assert.equal(res.brief.projectSummary.includes("$4,500"), true);

    assert.equal(res.checklist[0].text.includes("10-page"), false);
    assert.equal(res.checklist[0].text.includes("May"), false);
    assert.equal(res.checklist[0].text.includes("500)"), false);
    assert.equal(res.checklist[0].text.includes("$4,500"), true);
  });

  it("remaps merged itemIds in brief.fields and checklist so applyTbcDefaulting keeps valid fields and offsets stay intact", () => {
    const raw = "Our approved budget is $4,500.";
    const items: Item[] = [
      {
        id: "i1",
        category: "budget",
        status: "missing",
        label: "Budget missing",
        quote: null,
        value: null,
        reason: "No budget mentioned",
        source: "llm",
      },
      {
        id: "i2",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "approved budget is $4,500",
        value: "$4,500",
        reason: null,
        source: "llm",
      },
    ];
    const brief: Brief = {
      projectSummary: "Website with $4,500 budget.",
      fields: [{ key: "budget", label: "Budget", value: "$4,500", itemIds: ["i1"] }],
    };
    const checklist = [
      {
        id: "c1",
        text: "Confirm $4,500 budget",
        owner: "client" as const,
        done: false,
        itemIds: ["i1"],
      },
    ];

    const res = verifyTriageOutput(raw, items, brief, "general", checklist);
    assert.equal(res.brief.fields[0].value, "$4,500");
    assert.deepEqual(res.brief.fields[0].itemIds, ["i2"]);
    assert.deepEqual(res.checklist[0].itemIds, ["i2"]);

    const kept = res.items.find((i) => i.id === "i2");
    assert.ok(kept);
    assert.equal(
      raw.slice(kept.quoteStart, kept.quoteEnd),
      "approved budget is $4,500"
    );
  });
});
