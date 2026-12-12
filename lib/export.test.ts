import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildDocxBlob,
  buildExportFilename,
  buildPdfBlob,
  DOCX_MIME_TYPE,
  PDF_MIME_TYPE,
  stripMarkdown,
  type BriefExportData,
} from "./export";

function makeExportSample(): BriefExportData {
  const longNotes = Array.from(
    { length: 40 },
    (_, i) =>
      `Paragraph ${i + 1}: Café menu redesign, budget ₹45,000 🚀 with **bold** details and \`inline\` code.`
  ).join("\n\n");

  return {
    title: "Café & Bakery Launch 🚀",
    date: new Date("2026-12-13T12:00:00Z"),
    brief: {
      projectSummary: "### Modern website for café with ₹45,000 budget 🚀.",
      fields: [
        { key: "budget", label: "Budget", value: "₹45,000", itemIds: ["i1"] },
        { key: "deadline", label: "Deadline", value: "TBC", itemIds: [] },
        { key: "notes", label: "Extended Notes", value: longNotes, itemIds: ["i1"] },
      ],
    },
    items: [
      {
        id: "i1",
        category: "budget",
        status: "confirmed",
        label: "Budget",
        quote: "budget ₹45,000",
        value: "₹45,000",
        reason: null,
        source: "llm",
      },
      {
        id: "i2",
        category: "timeline",
        status: "missing",
        label: "Deadline",
        quote: null,
        value: null,
        reason: "No launch date provided.",
        source: "pillar",
      },
    ],
    questions: [
      { priority: 1, question: "What target launch date are you aiming for?", itemId: "i2" },
      { priority: 2, question: "Will you provide **brand** photos?", itemId: "i2" },
      { priority: 3, question: "Do you have a domain name?", itemId: "i2" },
    ],
    emailDraft: "Hi,\n\nThanks for reaching out about your **café** site 🚀.\n\nBest,\nAlex",
  };
}

describe("client-side export (lib/export.ts)", () => {
  it("strips raw markdown symbols and builds sensible filenames", () => {
    assert.equal(stripMarkdown("## **Hello** `world` [site](https://a.com)"), "Hello world site (https://a.com)");
    assert.equal(
      buildExportFilename("Café & Bakery 🚀", "docx", new Date("2026-12-13T00:00:00Z")),
      "brief-cafe-bakery-2026-12-13.docx"
    );
    assert.equal(
      buildExportFilename("Café & Bakery 🚀", "pdf", new Date("2026-12-13T00:00:00Z")),
      "brief-cafe-bakery-2026-12-13.pdf"
    );
  });

  it("generates a non-empty DOCX blob with the right MIME type for long unicode text", async () => {
    const blob = await buildDocxBlob(makeExportSample());
    assert.ok(blob instanceof Blob);
    assert.ok(blob.size > 0);
    assert.equal(blob.type, DOCX_MIME_TYPE);
  });

  it("generates a non-empty PDF blob with the right MIME type for long unicode text", async () => {
    const blob = await buildPdfBlob(makeExportSample());
    assert.ok(blob instanceof Blob);
    assert.ok(blob.size > 0);
    assert.equal(blob.type, PDF_MIME_TYPE);
  });
});
