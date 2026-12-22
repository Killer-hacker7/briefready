import { MAX_CLIENT_QUESTIONS, MIN_CLIENT_QUESTIONS } from "./constants";
import type { Brief, Category, ClientQuestion, Item } from "./schema";
import { sanitizeUnverifiedText } from "./verify";

const CATEGORY_IMPACT_RANK: Record<Category, number> = {
  timeline: 1,
  architecture: 2,
  integrations: 3,
  deliverables: 4,
  assets: 5,
  hosting: 6,
  design: 7,
  budget: 8,
  roles: 9,
  other: 10,
};

const FALLBACK_CONFIRMATION_QUESTIONS: readonly string[] = [
  "Could you confirm the target launch date or any key milestones we should plan around?",
  "Are there any additional pages, integrations, or constraints we should factor into the scope?",
  "Who will handle final content sign-off and provide any remaining assets?",
];

/**
 * Ranks missing and unclear items by how much they block the work
 * (deadline, technical scope/deliverables, and content/assets first).
 */
export function rankBlockingItems(items: readonly Item[]): Item[] {
  const blockers = items.filter(
    (item) => item.status === "missing" || item.status === "unclear"
  );

  return blockers
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const rankDiff =
        CATEGORY_IMPACT_RANK[a.item.category] -
        CATEGORY_IMPACT_RANK[b.item.category];
      if (rankDiff !== 0) return rankDiff;

      const statusWeight = (s: Item["status"]) => (s === "missing" ? 0 : 1);
      const statusDiff = statusWeight(a.item.status) - statusWeight(b.item.status);
      if (statusDiff !== 0) return statusDiff;

      return a.index - b.index;
    })
    .map((entry) => entry.item);
}

/**
 * Generates a neutral, non-leading clarification question for a Missing or Unclear item.
 */
export function buildNeutralQuestion(item: Item): string {
  const quote = item.quote?.trim();

  switch (item.category) {
    case "timeline":
      return item.status === "unclear" && quote
        ? `What specific target launch date or timeline are you aiming for (you mentioned "${quote}")?`
        : "What target launch date or deadline are you aiming for?";
    case "assets":
      return "Will you be providing the copy, photos, and branding assets, or should those be included in the scope?";
    case "hosting":
      return "Do you already have a domain name and hosting provider set up, or would you like recommendations?";
    case "architecture":
    case "integrations":
      return quote
        ? `Could you share any specific technical, platform, or integration requirements for "${quote}"?`
        : "Are there any specific platforms, tools, or technical integrations this needs to work with?";
    case "deliverables":
      return quote
        ? `Could you clarify the exact pages or features expected for "${quote}"?`
        : "Which specific pages, features, or deliverables should be included in this phase?";
    case "design":
      return quote
        ? `Do you have 1-2 reference websites or brand guidelines that show what you mean by "${quote}"?`
        : "Do you have existing brand guidelines or 1-2 reference websites for the visual style?";
    case "budget":
      return "Do you have a target budget range in mind for this project?";
    case "roles":
      return "Who will be the main point of contact for feedback and final sign-off?";
    default:
      return "Could you share any additional requirements or constraints we should account for?";
  }
}

/**
 * Selects the top 3-4 prioritised neutral questions from ranked blockers.
 * Pads with neutral confirmation questions if fewer than 3 blockers exist.
 */
export function selectClientQuestions(items: readonly Item[]): ClientQuestion[] {
  const ranked = rankBlockingItems(items);
  const seenQuestions = new Set<string>();
  const seenCategories = new Set<Category>();
  const selectedIds = new Set<string>();
  const questions: ClientQuestion[] = [];

  // Primary pass: at most one question per category so distinct gaps are covered first.
  for (const item of ranked) {
    if (questions.length >= MAX_CLIENT_QUESTIONS) break;
    if (seenCategories.has(item.category)) continue;
    const question = buildNeutralQuestion(item);
    if (seenQuestions.has(question)) continue;
    seenQuestions.add(question);
    seenCategories.add(item.category);
    selectedIds.add(item.id);
    questions.push({
      priority: questions.length + 1,
      question,
      itemId: item.id,
    });
  }

  // Secondary pass: fill up to MIN_CLIENT_QUESTIONS from remaining ranked items if needed.
  for (const item of ranked) {
    if (questions.length >= MIN_CLIENT_QUESTIONS) break;
    if (selectedIds.has(item.id)) continue;
    const question = buildNeutralQuestion(item);
    if (seenQuestions.has(question)) continue;
    seenQuestions.add(question);
    selectedIds.add(item.id);
    questions.push({
      priority: questions.length + 1,
      question,
      itemId: item.id,
    });
  }

  const fallbackItemId = items[0]?.id ?? "general";
  for (const fallback of FALLBACK_CONFIRMATION_QUESTIONS) {
    if (questions.length >= MIN_CLIENT_QUESTIONS) break;
    if (seenQuestions.has(fallback)) continue;
    seenQuestions.add(fallback);
    questions.push({
      priority: questions.length + 1,
      question: fallback,
      itemId: fallbackItemId,
    });
  }

  return questions;
}

function formatProjectTopic(projectSummary: string): string {
  const cleaned = projectSummary
    .trim()
    .replace(/[.?!]+$/, "")
    .replace(
      /^(?:the\s+)?client\s+(?:is\s+requesting|requests|wants|needs|requires|is\s+looking\s+for)\s+/i,
      ""
    )
    .replace(/\bthe\s+client['’]s\b/gi, "your")
    .replace(/\bthe\s+client\b/gi, "you")
    .replace(/\btheir\b/gi, "your")
    .replace(/\btheirs\b/gi, "yours")
    .replace(/\bthemselves\b/gi, "yourself")
    .replace(/\bthey\b/gi, "you")
    .replace(/\bthem\b/gi, "you")
    .trim();
  if (!cleaned) return "your project";
  return cleaned.charAt(0).toLowerCase() + cleaned.slice(1);
}

/**
 * Builds the client email draft from the design.md §6 template,
 * listing exactly the selected clientQuestions.
 */
export function buildEmailDraft(
  brief: Pick<Brief, "projectSummary">,
  questions: readonly ClientQuestion[],
  rawText?: string
): string {
  const safeSummary = rawText
    ? sanitizeUnverifiedText(brief.projectSummary, rawText, "your project")
    : brief.projectSummary;
  const topic = formatProjectTopic(safeSummary);
  const numbered = questions
    .map((q, idx) => {
      const qText = rawText
        ? sanitizeUnverifiedText(q.question, rawText, q.question)
        : q.question;
      return `${idx + 1}. ${qText}`;
    })
    .join("\n");

  return [
    `Hi [Name], thanks for reaching out about ${topic}. To give you an accurate quote, could you help me with a few quick details?`,
    numbered,
    "Once I have these, I can send a clear proposal. Thanks!",
  ].join("\n\n");
}

/**
 * Step 8: Ranks blockers, picks 3-4 neutral questions, and builds the email draft.
 */
export function buildQuestionsAndEmail(
  items: readonly Item[],
  brief: Pick<Brief, "projectSummary">,
  rawText?: string
): { clientQuestions: ClientQuestion[]; emailDraft: string } {
  const clientQuestions = selectClientQuestions(items);
  const emailDraft = buildEmailDraft(brief, clientQuestions, rawText);
  return { clientQuestions, emailDraft };
}
