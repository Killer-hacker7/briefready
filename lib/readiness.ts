import type { Brief, Category, ClientQuestion, Item } from "./schema";

export type ReadinessTier = "not-ready" | "needs-clarification" | "ready";

export interface ReadinessSummary {
  score: number;
  resolvedCount: number;
  totalCount: number;
  tier: ReadinessTier;
  label: string;
}

const CATEGORY_FIELD_PATTERNS: Record<Category, RegExp> = {
  timeline: /timeline|deadline|launch|date|schedule/i,
  hosting: /hosting|domain|infrastructure|server/i,
  assets: /asset|content|copy|brand|media/i,
  deliverables: /deliverable|scope|page|feature|type/i,
  design: /design|style|visual|look|ui|ux/i,
  budget: /budget|cost|price|pricing/i,
  architecture: /tech|stack|architecture|platform/i,
  integrations: /integration|api|payment|crm|tech/i,
  roles: /role|contact|sign-?off|owner|stakeholder/i,
  other: /other|constraint|note/i,
};

export const QUESTION_QUICK_ANSWERS: Record<Category, readonly string[]> = {
  timeline: ["2 weeks", "1 month", "Flexible"],
  hosting: ["Client has domain & hosting", "Need setup recommendations"],
  assets: ["Client provides copy & photos", "Include copy & assets in scope"],
  deliverables: ["5-page core website", "Single landing page", "Custom scope"],
  design: ["Modern & minimal", "Match existing brand", "Provide 2 style concepts"],
  budget: ["Under $1,000", "$1,000 - $3,000", "Quote-based"],
  architecture: ["Next.js / React", "WordPress / CMS", "Recommend best fit"],
  integrations: ["Contact form only", "Stripe payments", "CRM / email integration"],
  roles: ["Single point of contact", "Team review"],
  other: ["Confirmed in call", "Out of scope for Phase 1"],
};

/**
 * Finds the brief field corresponding to a client question by itemId first,
 * then by category keyword matching on field key/label.
 */
export function findMatchingBriefField(
  brief: Pick<Brief, "fields">,
  question: Pick<ClientQuestion, "itemId">,
  items?: readonly Item[]
): Brief["fields"][number] | null {
  const direct = brief.fields.find((f) => f.itemIds.includes(question.itemId));
  if (direct) return direct;

  const sourceItem = items?.find((i) => i.id === question.itemId);
  if (!sourceItem) return null;

  const pattern = CATEGORY_FIELD_PATTERNS[sourceItem.category];
  return (
    brief.fields.find(
      (f) => pattern.test(f.key) || pattern.test(f.label)
    ) ?? null
  );
}

/**
 * Computes a deterministic 0-100 readiness score from the current brief fields.
 * A field counts as resolved when it is non-empty and not "TBC".
 */
export function computeReadiness(brief: Pick<Brief, "fields">): ReadinessSummary {
  const totalCount = brief.fields.length;
  if (totalCount === 0) {
    return {
      score: 0,
      resolvedCount: 0,
      totalCount: 0,
      tier: "not-ready",
      label: "Not ready to quote",
    };
  }

  const resolvedCount = brief.fields.filter((field) => {
    const trimmed = field.value.trim();
    return trimmed.length > 0 && trimmed.toUpperCase() !== "TBC";
  }).length;

  const score = Math.round((resolvedCount / totalCount) * 100);

  if (score >= 80) {
    return {
      score,
      resolvedCount,
      totalCount,
      tier: "ready",
      label: "Ready to quote",
    };
  }

  if (score >= 40) {
    return {
      score,
      resolvedCount,
      totalCount,
      tier: "needs-clarification",
      label: "Needs clarification",
    };
  }

  return {
    score,
    resolvedCount,
    totalCount,
    tier: "not-ready",
    label: "Not ready to quote",
  };
}
