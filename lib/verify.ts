import { applyPillarBackstopWithMap, remapItemIds } from "./pillars";
import type { Brief, ChecklistEntry, Item, ProfileId } from "./schema";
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

export type NumberUnit =
  | "currency"
  | "percent"
  | "page"
  | "duration"
  | "none";

export interface UnitNumberToken {
  raw: string;
  value: number;
  unit: NumberUnit;
}

const UNIT_NUMBER_RE =
  /(?:([$₹€£]|\b(?:usd|inr)\b)\s*)?(\d+(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)([kKmM](?![a-zA-Z]))?(?:(%)|(?:\s*|-)(pages?|days?|weeks?|months?)\b|\s*(usd|inr)\b)?/gi;

function resolveUnit(
  prefixCurrency?: string,
  suffixPercent?: string,
  suffixWord?: string,
  suffixCurrency?: string
): NumberUnit {
  if (prefixCurrency || suffixCurrency) return "currency";
  if (suffixPercent) return "percent";
  if (suffixWord) {
    const word = suffixWord.toLowerCase();
    if (word.startsWith("page")) return "page";
    return "duration";
  }
  return "none";
}

function parseUnitToken(
  raw: string,
  prefixCurrency?: string,
  digits?: string,
  mult?: string,
  suffixPercent?: string,
  suffixWord?: string,
  suffixCurrency?: string
): UnitNumberToken | null {
  if (!digits) return null;
  const base = Number(digits.replace(/,/g, ""));
  if (!Number.isFinite(base)) return null;

  const multLower = mult?.toLowerCase();
  const multiplier = multLower === "k" ? 1_000 : multLower === "m" ? 1_000_000 : 1;

  return {
    raw,
    value: base * multiplier,
    unit: resolveUnit(prefixCurrency, suffixPercent, suffixWord, suffixCurrency),
  };
}

export function extractUnitNumberTokens(text: string): UnitNumberToken[] {
  const tokens: UnitNumberToken[] = [];
  const regex = new RegExp(UNIT_NUMBER_RE.source, "gi");
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const token = parseUnitToken(
      match[0],
      match[1],
      match[2],
      match[3],
      match[4],
      match[5],
      match[6]
    );
    if (token) {
      tokens.push(token);
    }
  }

  return tokens;
}

export function isUnitTokenSupported(
  generated: UnitNumberToken,
  sourceTokens: readonly UnitNumberToken[]
): boolean {
  return sourceTokens.some((src) => {
    if (Math.abs(generated.value - src.value) > 1e-9) {
      return false;
    }
    if (generated.unit === src.unit) {
      return true;
    }
    // A currency amount in the source (e.g. "$4,500") also validates unit-less equivalents ("4500", "4.5k").
    if (src.unit === "currency" && generated.unit === "none") {
      return true;
    }
    return false;
  });
}

/**
 * Replaces unverified unit-aware numbers, prices, page counts, durations, and month/day
 * tokens not supported by rawText with "TBC".
 */
export function sanitizeUnverifiedText(
  text: string,
  rawText: string,
  fallback = "Project details TBC"
): string {
  const normalizedRaw = normalizeText(rawText);
  const sourceTokens = extractUnitNumberTokens(rawText);
  const rawDateWords = new Set(extractDateWordTokens(normalizedRaw));

  let sanitized = text.replace(MONTH_OR_DAY_TOKEN_RE, (match) => {
    if (!rawDateWords.has(match.toLowerCase())) {
      return "TBC";
    }
    return match;
  });

  const unitRegex = new RegExp(UNIT_NUMBER_RE.source, "gi");
  sanitized = sanitized.replace(
    unitRegex,
    (
      fullMatch,
      prefixCurrency: string | undefined,
      digits: string | undefined,
      mult: string | undefined,
      suffixPercent: string | undefined,
      suffixWord: string | undefined,
      suffixCurrency: string | undefined
    ) => {
      const token = parseUnitToken(
        fullMatch,
        prefixCurrency,
        digits,
        mult,
        suffixPercent,
        suffixWord,
        suffixCurrency
      );
      if (!token) return fullMatch;
      return isUnitTokenSupported(token, sourceTokens) ? fullMatch : "TBC";
    }
  );

  sanitized = sanitized.replace(/\s+/g, " ").trim();
  return sanitized || fallback;
}

/**
 * Unit-aware audit of numbers in brief fields, brief.projectSummary, and checklist[].text.
 * Any field with an unsupported number/unit is set to "TBC"; unsupported numbers/dates in
 * projectSummary and checklist items are replaced with "TBC".
 */
export function auditBriefNumbers(
  brief: Brief,
  rawText: string,
  checklist: readonly ChecklistEntry[] = []
): Brief & { checklist?: ChecklistEntry[] } {
  const sourceTokens = extractUnitNumberTokens(rawText);

  const auditedFields = brief.fields.map((field) => {
    const fieldTokens = extractUnitNumberTokens(field.value);
    const hasInventedNumber = fieldTokens.some(
      (token) => !isUnitTokenSupported(token, sourceTokens)
    );
    if (hasInventedNumber) {
      return {
        ...field,
        value: "TBC",
      };
    }
    return field;
  });

  const auditedSummary = sanitizeUnverifiedText(
    brief.projectSummary,
    rawText,
    "Project inquiry (details TBC)."
  );

  const auditedChecklist = checklist.map((entry) => ({
    ...entry,
    text: sanitizeUnverifiedText(entry.text, rawText, entry.text),
  }));

  return {
    ...brief,
    projectSummary: auditedSummary,
    fields: auditedFields,
    ...(checklist.length > 0 ? { checklist: auditedChecklist } : {}),
  };
}

interface OffsetRange {
  start: number;
  end: number;
}

interface IndexedText {
  normalized: string;
  rawStarts: number[];
  rawEnds: number[];
}

function buildIndexedText(text: string, stripPunctuation: boolean): IndexedText {
  const chars: string[] = [];
  const rawStarts: number[] = [];
  const rawEnds: number[] = [];
  let lastWasSpace = true;

  for (let i = 0; i < text.length; ) {
    const codePoint = text.codePointAt(i);
    if (codePoint === undefined) break;
    const ch = String.fromCodePoint(codePoint);
    const step = ch.length;

    if (/\s/.test(ch)) {
      if (!lastWasSpace) {
        chars.push(" ");
        rawStarts.push(i);
        rawEnds.push(i + step);
        lastWasSpace = true;
      }
      i += step;
      continue;
    }

    if (stripPunctuation && !/[\p{L}\p{N}]/u.test(ch)) {
      i += step;
      continue;
    }

    const lower = ch.toLowerCase();
    for (let j = 0; j < lower.length; j++) {
      chars.push(lower[j]);
      rawStarts.push(i);
      rawEnds.push(i + step);
    }
    lastWasSpace = false;
    i += step;
  }

  while (chars.length > 0 && chars[chars.length - 1] === " ") {
    chars.pop();
    rawStarts.pop();
    rawEnds.pop();
  }

  return {
    normalized: chars.join(""),
    rawStarts,
    rawEnds,
  };
}

function overlapsUsed(candidate: OffsetRange, used: readonly OffsetRange[]): boolean {
  return used.some((u) => candidate.start < u.end && candidate.end > u.start);
}

function findUnusedInIndexed(
  indexed: IndexedText,
  needle: string,
  used: readonly OffsetRange[]
): OffsetRange | null {
  if (!needle) return null;
  let searchFrom = 0;
  while (searchFrom <= indexed.normalized.length - needle.length) {
    const idx = indexed.normalized.indexOf(needle, searchFrom);
    if (idx === -1) return null;
    const rawStart = indexed.rawStarts[idx];
    const rawEnd = indexed.rawEnds[idx + needle.length - 1];
    const candidate = { start: rawStart, end: rawEnd };
    if (!overlapsUsed(candidate, used)) {
      return candidate;
    }
    searchFrom = idx + 1;
  }
  return null;
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  let curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    [prev, curr] = [curr, prev];
  }

  return prev[b.length];
}

function findFuzzyMatch(
  indexed: IndexedText,
  normQuote: string,
  used: readonly OffsetRange[]
): OffsetRange | null {
  if (normQuote.length < 6 || indexed.normalized.length === 0) return null;

  const wordStarts: number[] = [0];
  for (let i = 1; i < indexed.normalized.length; i++) {
    if (indexed.normalized[i - 1] === " " && indexed.normalized[i] !== " ") {
      wordStarts.push(i);
    }
  }

  const minLen = Math.max(4, Math.floor(normQuote.length * 0.75));
  const maxLen = Math.ceil(normQuote.length * 1.25);

  let bestRange: OffsetRange | null = null;
  let bestScore = 0;

  for (const startIdx of wordStarts) {
    if (startIdx + minLen > indexed.normalized.length) break;
    const windowEndLimit = Math.min(indexed.normalized.length, startIdx + maxLen);

    for (let endIdx = startIdx + minLen; endIdx <= windowEndLimit; endIdx++) {
      const isAtWordEnd =
        endIdx === indexed.normalized.length || indexed.normalized[endIdx] === " ";
      if (!isAtWordEnd) continue;

      const candidate: OffsetRange = {
        start: indexed.rawStarts[startIdx],
        end: indexed.rawEnds[endIdx - 1],
      };
      if (overlapsUsed(candidate, used)) continue;

      const slice = indexed.normalized.slice(startIdx, endIdx);
      const dist = levenshteinDistance(normQuote, slice);
      const maxDim = Math.max(normQuote.length, slice.length);
      const similarity = 1 - dist / maxDim;

      if (similarity >= 0.8 && similarity > bestScore) {
        bestScore = similarity;
        bestRange = candidate;
      }
    }
  }

  return bestRange;
}

function findQuoteOffsets(
  rawText: string,
  quote: string,
  used: readonly OffsetRange[],
  indexedNormalized: IndexedText,
  indexedAlphaNum: IndexedText
): OffsetRange | null {
  // 1. Exact match (first unused occurrence)
  let searchFrom = 0;
  while (searchFrom <= rawText.length - quote.length) {
    const idx = rawText.indexOf(quote, searchFrom);
    if (idx === -1) break;
    const candidate = { start: idx, end: idx + quote.length };
    if (!overlapsUsed(candidate, used)) {
      return candidate;
    }
    searchFrom = idx + 1;
  }

  // 2. Case/whitespace-insensitive match
  const normQuote = buildIndexedText(quote, false).normalized;
  const ciMatch = findUnusedInIndexed(indexedNormalized, normQuote, used);
  if (ciMatch) return ciMatch;

  // 3. Fuzzy match: punctuation-stripped exact match, then similarity window
  const alphaNumQuote = buildIndexedText(quote, true).normalized;
  const strippedMatch = findUnusedInIndexed(indexedAlphaNum, alphaNumQuote, used);
  if (strippedMatch) return strippedMatch;

  return findFuzzyMatch(indexedNormalized, normQuote, used);
}

/**
 * Resolves character offsets (quoteStart, quoteEnd) in rawText for each item's quote.
 * Chooses the first unused occurrence when a quote appears multiple times.
 * Leaves quoteStart and quoteEnd undefined if no match is found.
 */
export function attachQuoteOffsets(items: readonly Item[], rawText: string): Item[] {
  const indexedNormalized = buildIndexedText(rawText, false);
  const indexedAlphaNum = buildIndexedText(rawText, true);
  const usedRanges: OffsetRange[] = [];

  return items.map((item) => {
    const quote = item.quote?.trim();
    if (!quote) {
      const rest = { ...item };
      delete rest.quoteStart;
      delete rest.quoteEnd;
      return rest;
    }

    const match = findQuoteOffsets(
      rawText,
      quote,
      usedRanges,
      indexedNormalized,
      indexedAlphaNum
    );

    if (!match) {
      const rest = { ...item };
      delete rest.quoteStart;
      delete rest.quoteEnd;
      return rest;
    }

    usedRanges.push(match);
    return {
      ...item,
      quoteStart: match.start,
      quoteEnd: match.end,
    };
  });
}

/**
 * Runs trust pipeline steps 3 (quote check), 4 (numeric/date audit),
 * 5 (vague-word guard), 6 (pillar backstop), quote offset resolution,
 * and 7 (TBC defaulting + brief number audit).
 */
export function verifyTriageOutput(
  rawText: string,
  items: Item[],
  brief: Brief,
  profileId?: ProfileId,
  checklist: ChecklistEntry[] = []
): {
  items: Item[];
  brief: Brief;
  checklist: ChecklistEntry[];
  demoted: number;
  dropped: number;
} {
  const quoteChecked = verifyQuotes(items, rawText);
  const numberChecked = auditNumbersAndDates(quoteChecked.items, rawText);
  const vagueGuarded = applyVagueWordGuard(numberChecked.items, rawText);
  const { items: pillarChecked, idMap } = applyPillarBackstopWithMap(
    vagueGuarded,
    profileId
  );
  const itemsWithOffsets = attachQuoteOffsets(pillarChecked, rawText);
  const remappedBrief: Brief = {
    ...brief,
    fields: brief.fields.map((field) => ({
      ...field,
      itemIds: remapItemIds(field.itemIds, idMap),
    })),
  };
  const remappedChecklist = checklist.map((entry) => ({
    ...entry,
    itemIds: remapItemIds(entry.itemIds, idMap),
  }));
  const tbcBrief = applyTbcDefaulting(remappedBrief, itemsWithOffsets);
  const audited = auditBriefNumbers(tbcBrief, rawText, remappedChecklist);
  const verifiedBrief: Brief = {
    projectSummary: audited.projectSummary,
    fields: audited.fields,
  };

  return {
    items: itemsWithOffsets,
    brief: verifiedBrief,
    checklist: audited.checklist ?? checklist,
    demoted: quoteChecked.demoted + numberChecked.demoted,
    dropped: quoteChecked.dropped,
  };
}
