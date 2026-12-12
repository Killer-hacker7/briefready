import { applyPillarBackstop } from "./pillars";
import type { Brief, Item } from "./schema";
import { applyVagueWordGuard } from "./vague";

const MONTH_OR_DAY_TOKEN_RE =
  /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/gi;

const NUMBER_TOKEN_RE = /\d+(?:[.,]\d+)*/g;

/**
 * Normalises text by collapsing whitespace and lowercasing only.
 */
export function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

function demoteItem(item: Item, reason: string): Item {
  return {
    ...item,
    status: "missing",
    quote: null,
    value: null,
    reason,
  };
}

/**
 * Step 3: Verifies that every confirmed and unclear item's quote exists verbatim
 * (after whitespace collapse + case-folding) in the raw client text.
 * Failed confirmed items are demoted to missing; failed unclear items are dropped.
 */
export function verifyQuotes(
  items: Item[],
  rawText: string
): { items: Item[]; demoted: number; dropped: number } {
  const normalizedRaw = normalizeText(rawText);
  const verified: Item[] = [];
  let demoted = 0;
  let dropped = 0;

  for (const item of items) {
    if (item.status === "missing") {
      verified.push(item);
      continue;
    }

    const normalizedQuote = item.quote ? normalizeText(item.quote) : "";
    const quoteFound =
      normalizedQuote.length > 0 && normalizedRaw.includes(normalizedQuote);

    if (quoteFound) {
      verified.push(item);
      continue;
    }

    if (item.status === "confirmed") {
      demoted++;
      verified.push(
        demoteItem(
          item,
          "Demoted: quoted text could not be verified in the client message."
        )
      );
    } else {
      dropped++;
    }
  }

  return { items: verified, demoted, dropped };
}

function extractNumericTokens(text: string): string[] {
  const matches = text.match(NUMBER_TOKEN_RE) ?? [];
  return matches.map((token) => token.replace(/,/g, ""));
}

function extractDateWordTokens(text: string): string[] {
  const matches = text.match(MONTH_OR_DAY_TOKEN_RE) ?? [];
  return matches.map((token) => token.toLowerCase());
}

/**
 * Step 4: Audits confirmed item values for numbers or date/month tokens
 * that do not appear in the raw client text. Any mismatch demotes the item.
 */
export function auditNumbersAndDates(
  items: Item[],
  rawText: string
): { items: Item[]; demoted: number } {
  const normalizedRaw = normalizeText(rawText);
  const rawNumbers = new Set(extractNumericTokens(normalizedRaw));
  const rawDateWords = new Set(extractDateWordTokens(normalizedRaw));
  let demoted = 0;

  const audited = items.map((item) => {
    if (item.status !== "confirmed" || !item.value) {
      return item;
    }

    const normalizedValue = normalizeText(item.value);
    const valueNumbers = extractNumericTokens(normalizedValue);
    const hasInventedNumber = valueNumbers.some((num) => !rawNumbers.has(num));

    const valueDateWords = extractDateWordTokens(normalizedValue);
    const hasInventedDate = valueDateWords.some(
      (word) => !rawDateWords.has(word)
    );

    if (hasInventedNumber || hasInventedDate) {
      demoted++;
      return demoteItem(
        item,
        "Demoted: value contained numbers or dates not found in the client message."
      );
    }

    return item;
  });

  return { items: audited, demoted };
}

/**
 * Step 7: Defaults brief fields with no verified confirmed supporting item to "TBC".
 */
export function applyTbcDefaulting(brief: Brief, items: Item[]): Brief {
  const confirmedIds = new Set(
    items.filter((item) => item.status === "confirmed").map((item) => item.id)
  );

  return {
    ...brief,
    fields: brief.fields.map((field) => {
      const hasConfirmedSupport = field.itemIds.some((id) =>
        confirmedIds.has(id)
      );
      if (hasConfirmedSupport) {
        return field;
      }
      return {
        ...field,
        value: "TBC",
      };
    }),
  };
}

/**
 * Audits every number in each brief field against the numbers in rawText
 * (treating comma-formatted numbers like 4,500 and 4500 as equal).
 * Any field containing a number not present in rawText is set to "TBC".
 */
export function auditBriefNumbers(brief: Brief, rawText: string): Brief {
  const rawNumbers = new Set(extractNumericTokens(normalizeText(rawText)));

  return {
    ...brief,
    fields: brief.fields.map((field) => {
      const fieldNumbers = extractNumericTokens(normalizeText(field.value));
      const hasInventedNumber = fieldNumbers.some((num) => !rawNumbers.has(num));
      if (hasInventedNumber) {
        return {
          ...field,
          value: "TBC",
        };
      }
      return field;
    }),
  };
}

/**
 * Runs trust pipeline steps 3 (quote check), 4 (numeric/date audit),
 * 5 (vague-word guard), 6 (pillar backstop), and 7 (TBC defaulting + brief number audit).
 */
export function verifyTriageOutput(
  rawText: string,
  items: Item[],
  brief: Brief
): { items: Item[]; brief: Brief; demoted: number; dropped: number } {
  const quoteChecked = verifyQuotes(items, rawText);
  const numberChecked = auditNumbersAndDates(quoteChecked.items, rawText);
  const vagueGuarded = applyVagueWordGuard(numberChecked.items, rawText);
  const pillarChecked = applyPillarBackstop(vagueGuarded);
  const tbcBrief = applyTbcDefaulting(brief, pillarChecked);
  const verifiedBrief = auditBriefNumbers(tbcBrief, rawText);

  return {
    items: pillarChecked,
    brief: verifiedBrief,
    demoted: quoteChecked.demoted + numberChecked.demoted,
    dropped: quoteChecked.dropped,
  };
}
