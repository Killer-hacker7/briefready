import type { Brief, ChecklistEntry, ClientQuestion } from "./schema";

/**
 * Formats an edited Brief as clean Markdown.
 */
export function formatBriefMarkdown(brief: Brief): string {
  const lines = [
    "# Project Brief",
    "",
    "## Project Summary",
    brief.projectSummary.trim() || "TBC",
    "",
    "## Details",
    ...brief.fields.map(
      (field) => `- **${field.label}:** ${field.value.trim() || "TBC"}`
    ),
  ];

  return lines.join("\n");
}

/**
 * Formats the two-group checklist ("You deliver" and "Client provides") as Markdown.
 */
export function formatChecklistMarkdown(entries: ChecklistEntry[]): string {
  const formatGroup = (items: ChecklistEntry[]) =>
    items.length > 0
      ? items.map((item) => `- [${item.done ? "x" : " "}] ${item.text}`)
      : ["- _None_"];

  const builderItems = entries.filter((item) => item.owner === "builder");
  const clientItems = entries.filter((item) => item.owner === "client");

  const lines = [
    "# Deliverables Checklist",
    "",
    "## You deliver",
    ...formatGroup(builderItems),
    "",
    "## Client provides",
    ...formatGroup(clientItems),
  ];

  return lines.join("\n");
}

/**
 * Formats a single-block emailDraft into separate lines for greeting,
 * numbered questions, and closing line. Does nothing if line breaks already exist.
 */
export function formatEmailDraftForDisplay(raw: string): string {
  if (!raw || raw.includes("\n")) {
    return raw;
  }

  let formatted = raw.trim().replace(/\s+(\d+\.\s)/g, "\n$1");
  formatted = formatted.replace(/\n(1\.\s)/, "\n\n$1");

  const lines = formatted.split("\n");
  const lastIndex = lines.length - 1;
  if (lastIndex >= 1 && /^\d+\.\s/.test(lines[lastIndex])) {
    lines[lastIndex] = lines[lastIndex].replace(
      /\?\s+([A-Z])/,
      "?\n\n$1"
    );
  }

  return lines.join("\n");
}

/**
 * Formats the numbered client questions and editable email draft as Markdown.
 */
export function formatQuestionsMarkdown(
  questions: ClientQuestion[],
  emailDraft: string
): string {
  const sorted = [...questions].sort((a, b) => a.priority - b.priority);
  const lines = [
    "# Clarification Questions",
    "",
    ...sorted.map((q, index) => `${index + 1}. ${q.question}`),
    "",
    "## Client Email Draft",
    "",
    emailDraft.trim(),
  ];

  return lines.join("\n");
}
