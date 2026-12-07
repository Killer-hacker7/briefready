import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildQuestionsAndEmail, rankBlockingItems } from "./questions";
import type { Item } from "./schema";

describe("step 8: question ranking, selection, and email draft", () => {
  it("handles a message with many gaps: ranks deadline/scope/content first, returns 4 neutral questions, and formats emailDraft from design.md", () => {
    const items: Item[] = [
      {
        id: "i1",
        category: "budget",
        status: "missing",
        label: "Budget",
        quote: null,
        value: null,
        reason: "No budget mentioned",
        source: "llm",
      },
      {
        id: "i2",
        category: "design",
        status: "unclear",
        label: "Visual style",
        quote: "modern",
        value: null,
        reason: "Subjective",
        source: "lexicon",
      },
      {
        id: "i3",
        category: "assets",
        status: "missing",
        label: "Content and assets ownership",
        quote: null,
        value: null,
        reason: "No assets mentioned",
        source: "pillar",
      },
      {
        id: "i4",
        category: "architecture",
        status: "missing",
        label: "Technical scope",
        quote: null,
        value: null,
        reason: "No stack mentioned",
        source: "pillar",
      },
      {
        id: "i5",
        category: "timeline",
        status: "missing",
        label: "Deadline",
        quote: null,
        value: null,
        reason: "No deadline mentioned",
        source: "pillar",
      },
      {
        id: "i6",
        category: "hosting",
        status: "missing",
        label: "Hosting and domain",
        quote: null,
        value: null,
        reason: "No hosting mentioned",
        source: "pillar",
      },
      {
        id: "i7",
        category: "deliverables",
        status: "unclear",
        label: "Site scope",
        quote: "simple website",
        value: null,
        reason: "Subjective",
        source: "llm",
      },
    ];

    const ranked = rankBlockingItems(items);
    assert.equal(ranked[0].id, "i5"); // timeline first
    assert.equal(ranked[1].id, "i4"); // architecture (technical scope) second
    assert.equal(ranked[2].id, "i7"); // deliverables third
    assert.equal(ranked[3].id, "i3"); // assets fourth

    const { clientQuestions, emailDraft } = buildQuestionsAndEmail(items, {
      projectSummary: "Website for a dental clinic in Seattle.",
    });

    assert.equal(clientQuestions.length, 4);
    assert.deepEqual(
      clientQuestions.map((q) => q.priority),
      [1, 2, 3, 4]
    );
    assert.deepEqual(
      clientQuestions.map((q) => q.itemId),
      ["i5", "i4", "i7", "i3"]
    );

    // Neutral, non-leading check (no assumed timeframe)
    assert.ok(clientQuestions[0].question.includes("launch date or deadline"));
    assert.ok(!clientQuestions[0].question.includes("2 weeks"));

    // design.md §6 template check
    assert.ok(
      emailDraft.startsWith(
        "Hi [Name], thanks for reaching out about website for a dental clinic in Seattle. To give you an accurate quote, could you help me with a few quick details?"
      )
    );
    for (let i = 0; i < clientQuestions.length; i++) {
      assert.ok(emailDraft.includes(`${i + 1}. ${clientQuestions[i].question}`));
    }
    assert.ok(
      emailDraft.endsWith("Once I have these, I can send a clear proposal. Thanks!")
    );
  });

  it("handles a message with very few gaps: still returns 3 valid neutral questions and matching emailDraft", () => {
    const items: Item[] = [
      {
        id: "i1",
        category: "deliverables",
        status: "confirmed",
        label: "Shopify store",
        quote: "Shopify store",
        value: "Shopify store",
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "timeline",
        status: "confirmed",
        label: "Launch date",
        quote: "January 20",
        value: "January 20",
        reason: null,
        source: "llm",
      },
      {
        id: "i3",
        category: "hosting",
        status: "missing",
        label: "Hosting and domain",
        quote: null,
        value: null,
        reason: "Domain setup not mentioned",
        source: "pillar",
      },
    ];

    const { clientQuestions, emailDraft } = buildQuestionsAndEmail(items, {
      projectSummary: "Shopify store launching January 20.",
    });

    assert.equal(clientQuestions.length, 3);
    assert.deepEqual(
      clientQuestions.map((q) => q.priority),
      [1, 2, 3]
    );
    assert.equal(clientQuestions[0].itemId, "i3");
    assert.ok(emailDraft.includes(`1. ${clientQuestions[0].question}`));
    assert.ok(emailDraft.includes(`2. ${clientQuestions[1].question}`));
    assert.ok(emailDraft.includes(`3. ${clientQuestions[2].question}`));
    assert.ok(!emailDraft.includes("4. "));
  });

  it("deduplicates same-category blockers and strips third-person 'The client requires' prefix in emailDraft", () => {
    const items: Item[] = [
      {
        id: "t1",
        category: "timeline",
        status: "missing",
        label: "Deadline",
        quote: null,
        value: null,
        reason: "No deadline mentioned",
        source: "pillar",
      },
      {
        id: "t2",
        category: "timeline",
        status: "unclear",
        label: "Launch urgency",
        quote: "launch quickly",
        value: null,
        reason: "Subjective",
        source: "lexicon",
      },
      {
        id: "a1",
        category: "assets",
        status: "missing",
        label: "Assets",
        quote: null,
        value: null,
        reason: "No assets mentioned",
        source: "pillar",
      },
      {
        id: "h1",
        category: "hosting",
        status: "missing",
        label: "Hosting",
        quote: null,
        value: null,
        reason: "No hosting mentioned",
        source: "pillar",
      },
    ];

    const { clientQuestions, emailDraft } = buildQuestionsAndEmail(items, {
      projectSummary: "The client requires a landing page for their bakery.",
    });

    assert.equal(clientQuestions.length, 3);
    assert.deepEqual(
      clientQuestions.map((q) => q.itemId),
      ["t1", "a1", "h1"]
    );
    assert.ok(
      emailDraft.startsWith(
        "Hi [Name], thanks for reaching out about a landing page for their bakery."
      )
    );
  });
});
