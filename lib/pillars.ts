import type { Category, Item } from "./schema";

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
  const verifiedItems = items.filter((item) => item.status === "confirmed");

  return verifiedItems.some((item) => {
    if (pillar.acceptedCategories.includes(item.category)) {
      return true;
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
 * Adds a Missing item (source "pillar") for each required decision not covered by a verified item.
 */
export function applyPillarBackstop(items: Item[]): Item[] {
  const result = [...items];
  const existingIds = new Set(result.map((item) => item.id));

  for (const pillar of REQUIRED_PILLARS) {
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

  return result;
}
