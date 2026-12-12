import { getProjectProfile } from "./profiles";
import type { Category, Item, ProfileId } from "./schema";

export interface RequiredPillar {
  key: string;
  category: Category;
  acceptedCategories: readonly Category[];
  keywords: readonly string[];
  label: string;
  reason: string;
}

export const REQUIRED_PILLARS: readonly RequiredPillar[] = [
  {
    key: "deadline",
    category: "timeline",
    acceptedCategories: ["timeline"],
    keywords: ["deadline", "launch date", "due date", "delivery date", "by "],
    label: "Deadline",
    reason: "No specific launch date or deadline was provided.",
  },
  {
    key: "assets",
    category: "assets",
    acceptedCategories: ["assets"],
    keywords: ["asset", "copy", "content", "photo", "image", "logo", "brand"],
    label: "Content and assets ownership",
    reason: "No mention of who provides copy, photos, logos, or brand assets.",
  },
  {
    key: "hosting",
    category: "hosting",
    acceptedCategories: ["hosting"],
    keywords: ["hosting", "domain", "dns", "vercel", "netlify", "aws", "server"],
    label: "Hosting and domain",
    reason: "No domain name or hosting setup was mentioned.",
  },
  {
    key: "technical_scope",
    category: "architecture",
    acceptedCategories: ["architecture", "integrations"],
    keywords: [
      "shopify",
      "wordpress",
      "next.js",
      "react",
      "cms",
      "api",
      "integration",
      "database",
      "stripe",
      "booking",
      "form",
      "platform",
    ],
    label: "Technical scope",
    reason: "No technical stack, platform, or integration requirements were specified.",
  },
];

function isPillarCovered(pillar: RequiredPillar, items: readonly Item[]): boolean {
  return items.some((item) => {
    if (pillar.acceptedCategories.includes(item.category)) {
      return true;
    }
    if (item.status !== "confirmed") {
      return false;
    }
    const text = [item.label, item.value ?? "", item.quote ?? ""].join(" ").toLowerCase();
    return pillar.keywords.some((kw) => text.includes(kw));
  });
}

function nextPillarId(existingIds: Set<string>): string {
  let index = 1;
  while (existingIds.has(`pillar-${index}`)) {
    index++;
  }
  const id = `pillar-${index}`;
  existingIds.add(id);
  return id;
}

/**
 * Step 6: Deterministic pillar backstop.
 * Adds a Missing item (source "pillar") for each required decision (plus profile-specific pillars)
 * not covered by a verified item.
 */
export function applyPillarBackstop(items: Item[], profileId?: ProfileId): Item[] {
  const result = [...items];
  const existingIds = new Set(result.map((item) => item.id));
  const profile = getProjectProfile(profileId);
  const allPillars: readonly RequiredPillar[] = [
    ...REQUIRED_PILLARS,
    ...profile.extraPillars,
  ];

  for (const pillar of allPillars) {
    if (isPillarCovered(pillar, result)) {
      continue;
    }

    result.push({
      id: nextPillarId(existingIds),
      category: pillar.category,
      status: "missing",
      label: pillar.label,
      quote: null,
      value: null,
      reason: pillar.reason,
      source: "pillar",
    });
  }

  return dedupeItemsByCategory(result);
}

function hasSourceQuote(item: Item): boolean {
  return Boolean(item.quote && item.quote.trim().length > 0);
}

function combineReasonText(primary: Item, secondary: Item): string | null {
  if (primary.status === "confirmed") {
    return primary.reason;
  }
  const primaryText = primary.reason?.trim() ?? "";
  const secondaryText = secondary.reason?.trim() ?? "";
  if (!primaryText) return secondaryText || null;
  if (!secondaryText) return primaryText;

  const primaryLower = primaryText.toLowerCase();
  const secondaryLower = secondaryText.toLowerCase();
  if (primaryLower === secondaryLower || primaryLower.includes(secondaryLower)) {
    return primaryText;
  }
  if (secondaryLower.includes(primaryLower)) {
    return secondaryText;
  }
  return `${primaryText} ${secondaryText}`;
}

function mergeDuplicateItems(existing: Item, incoming: Item): Item {
  const existingHasQuote = hasSourceQuote(existing);
  const incomingHasQuote = hasSourceQuote(incoming);

  let winner = existing;
  let loser = incoming;

  if (existingHasQuote !== incomingHasQuote) {
    if (incomingHasQuote) {
      winner = incoming;
      loser = existing;
    }
  } else if (existingHasQuote && incomingHasQuote) {
    const existingIsBlocker =
      existing.status === "missing" || existing.status === "unclear";
    const incomingIsBlocker =
      incoming.status === "missing" || incoming.status === "unclear";
    if (existing.status === "confirmed" && incomingIsBlocker) {
      winner = incoming;
      loser = existing;
    } else if (incoming.status === "confirmed" && existingIsBlocker) {
      winner = existing;
      loser = incoming;
    }
  }

  return {
    ...winner,
    reason: combineReasonText(winner, loser),
  };
}

/**
 * Deduplicates triage items by category so at most one card appears per category.
 * Prefers cards with a source quote; if both have quotes and conflict on status,
 * prefers Missing/Unclear over Confirmed; combines differing question/reason text.
 */
export function dedupeItemsByCategory(items: readonly Item[]): Item[] {
  const byCategory = new Map<Category, number>();
  const result: Item[] = [];

  for (const item of items) {
    const existingIndex = byCategory.get(item.category);
    if (existingIndex === undefined) {
      byCategory.set(item.category, result.length);
      result.push(item);
      continue;
    }

    result[existingIndex] = mergeDuplicateItems(result[existingIndex], item);
  }

  return result;
}
