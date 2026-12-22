import type { Category, Item } from "./schema";

export interface VagueTerm {
  term: string;
  category: Category;
  label: string;
  reason: string;
}

export const VAGUE_TERMS: readonly VagueTerm[] = [
  {
    term: "modern",
    category: "design",
    label: "Visual style",
    reason: "\"modern\" is subjective; reference examples are needed to align on style.",
  },
  {
    term: "clean",
    category: "design",
    label: "Visual style",
    reason: "\"clean\" is subjective; specific layout or style references are needed.",
  },
  {
    term: "simple",
    category: "design",
    label: "Scope & style",
    reason: "\"simple\" is subjective and does not define exact pages or functionality.",
  },
  {
    term: "fast",
    category: "timeline",
    label: "Timeline / performance",
    reason: "\"fast\" is unmeasurable without a target date or performance metric.",
  },
  {
    term: "quickly",
    category: "timeline",
    label: "Launch urgency",
    reason: "\"quickly\" does not specify a calendar date or target timeline.",
  },
  {
    term: "asap",
    category: "timeline",
    label: "Launch urgency",
    reason: "\"ASAP\" does not specify a calendar deadline or target launch date.",
  },
  {
    term: "soon",
    category: "timeline",
    label: "Launch urgency",
    reason: "\"soon\" does not establish an actionable timeline or fixed launch date.",
  },
  {
    term: "cutting-edge",
    category: "design",
    label: "Design / tech expectation",
    reason: "\"cutting-edge\" is subjective and needs concrete examples or requirements.",
  },
  {
    term: "nice",
    category: "design",
    label: "Visual style",
    reason: "\"nice\" is subjective and does not specify concrete design preferences.",
  },
  {
    term: "sleek",
    category: "design",
    label: "Visual style",
    reason: "\"sleek\" is subjective; visual references are needed to align on style.",
  },
  {
    term: "minimal",
    category: "design",
    label: "Visual style",
    reason: "\"minimal\" is subjective without examples of desired layout and density.",
  },
  {
    term: "user-friendly",
    category: "design",
    label: "Usability expectation",
    reason: "\"user-friendly\" is subjective and needs specific UX requirements.",
  },
  {
    term: "intuitive",
    category: "design",
    label: "Usability expectation",
    reason: "\"intuitive\" is subjective without concrete user-flow examples.",
  },
  {
    term: "professional",
    category: "design",
    label: "Visual style",
    reason: "\"professional\" is subjective; brand guidelines or examples are needed.",
  },
  {
    term: "urgent",
    category: "timeline",
    label: "Launch urgency",
    reason: "\"urgent\" does not specify an exact deadline or delivery date.",
  },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findTermMatch(text: string, term: string): string | null {
  const regex = new RegExp(`\\b${escapeRegex(term)}\\b`, "i");
  const match = regex.exec(text);
  return match ? match[0] : null;
}

function nextLexiconId(existingIds: Set<string>): string {
  let index = 1;
  while (existingIds.has(`lexicon-${index}`)) {
    index++;
  }
  const id = `lexicon-${index}`;
  existingIds.add(id);
  return id;
}

const CONCRETE_FACT_RE =
  /\d|\b(?:shopify|wordpress|next\.?js|react|webflow|stripe|hubspot|mailchimp|calendly|vercel|cloudflare|namecheap|godaddy|figma|cms|crm|seo|api|oauth|booking|checkout|contact form|login|portal|blog|gallery|storefront|ecommerce|e-commerce)\b/i;

const CONCRETE_DELIVERABLE_RE =
  /\b(?:website|web\s*app|webapp|mobile\s+app|landing\s+page|homepage|storefront|e-?commerce|portfolio|dashboard|redesign|logo|brand\s+identity|newsletter|bakery|clinic|restaurant|salon)\b/i;

function hasConcreteFact(item: Item, text: string): boolean {
  if (CONCRETE_FACT_RE.test(text)) return true;
  return item.category === "deliverables" && CONCRETE_DELIVERABLE_RE.test(text);
}

/**
 * Step 5: Deterministic vague-word guard.
 * - Any confirmed item whose quote or value contains a listed vague word is switched to unclear,
 *   UNLESS it also carries a concrete fact (numbers, dates, or specific platforms/features),
 *   in which case the confirmed item & value are preserved and a separate unclear item is added.
 * - Any listed vague word present in rawText that is not covered by an unclear item is added
 *   as an unclear item with source "lexicon".
 */
export function applyVagueWordGuard(items: Item[], rawText: string): Item[] {
  const updated: Item[] = items.map((item) => {
    if (item.status !== "confirmed") {
      return item;
    }

    const haystack = [item.quote ?? "", item.value ?? ""].join(" ");
    const matched = VAGUE_TERMS.find((entry) => findTermMatch(haystack, entry.term) !== null);
    if (!matched) {
      return item;
    }

    if (hasConcreteFact(item, haystack)) {
      return item;
    }

    return {
      ...item,
      status: "unclear",
      value: null,
      reason: matched.reason,
    };
  });

  const existingIds = new Set(updated.map((item) => item.id));

  for (const entry of VAGUE_TERMS) {
    const rawMatch = findTermMatch(rawText, entry.term);
    if (!rawMatch) {
      continue;
    }

    const alreadyCovered = updated.some((item) => {
      if (item.status !== "unclear") return false;
      const itemText = [item.quote ?? "", item.value ?? "", item.label].join(" ");
      return findTermMatch(itemText, entry.term) !== null;
    });

    if (alreadyCovered) {
      continue;
    }

    updated.push({
      id: nextLexiconId(existingIds),
      category: entry.category,
      status: "unclear",
      label: entry.label,
      quote: rawMatch,
      value: null,
      reason: entry.reason,
      source: "lexicon",
    });
  }

  return updated;
}
