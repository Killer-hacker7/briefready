# BriefReady: Architecture

Version 2.0 (5 Dec 2026). Matches the Round 2 submission form: Next.js (App Router) + Tailwind on Vercel, one serverless route, Gemini with JSON schema mode.

## 1. Overview
Stateless app. The browser holds all user state; one route handler makes a single LLM call, then verifies and hardens the result before returning it.

```
┌────────────────────── Browser (Next.js client components) ──────────────────────┐
│  InputPane ─► POST /api/triage ─► state store ─► Triage / Brief / Checklist /   │
│  (≤5,000 chars)                                   Questions / Copy              │
│                                      │   R3: localStorage workspaces + history  │
│                                      │   R3: export (.docx/.pdf) in the browser │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │ HTTPS JSON
┌──────────────────────────────────────▼──────────────────────────────────────────┐
│ app/api/triage/route.ts (Vercel serverless)                                     │
│ 1 validate  2 Gemini call  3 parse+Zod  4 verify quotes  5 vague-word guard     │
│ 6 pillar backstop  7 TBC defaulting  8 pick 3-4 questions + email  9 respond    │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │ key in server env var
                                 Gemini API (temperature 0.1, JSON schema mode)
```

## 2. Tech Stack
| Layer | Choice | Notes |
|---|---|---|
| Frontend | Next.js 14 (App Router), React, TypeScript, Tailwind CSS | Responsive dual-pane UI |
| Backend | Next.js Route Handler on Vercel | Keeps the API key off the client |
| AI | Google Gemini via its official SDK, `temperature: 0.1`, `responseMimeType: "application/json"` + `responseSchema` | **Model name comes from `GEMINI_MODEL`.** See §10 |
| Validation | Zod | One schema for route and client |
| Storage | None in Round 2; `localStorage` in Round 3 | No database |
| Clipboard | `navigator.clipboard` with `execCommand` fallback | Toast confirmation |
| Export (R3) | `docx` package for .docx; `pdfmake` or `@react-pdf/renderer` for .pdf (decide at start of R3) | Generated in the browser, no server storage |
| Hosting | Vercel + GitHub, preview per PR | |

## 3. Data Contract
```ts
type Status = "confirmed" | "unclear" | "missing";
type Category =
  | "deliverables" | "design" | "timeline" | "assets"
  | "integrations" | "architecture" | "hosting" | "budget" | "roles" | "other";
// Filter groups used by Round 3 pills
type Group = "Deliverables" | "Timeline" | "Assets" | "Technical Scope" | "Other";
// deliverables,design -> Deliverables | timeline -> Timeline | assets -> Assets
// integrations,architecture,hosting -> Technical Scope | budget,roles,other -> Other

interface Item {
  id: string;                 // "i1", "i2"...
  category: Category;
  status: Status;
  label: string;              // "Deadline"
  quote: string | null;       // required for confirmed/unclear; null for missing
  value: string | null;       // restated fact, confirmed only
  reason: string | null;      // why unclear, or why a missing item blocks work
  source: "llm" | "lexicon" | "pillar";   // who created it, for audit
}

interface Brief { projectSummary: string; fields: { key: string; label: string; value: string; itemIds: string[] }[] } // "TBC" when unsupported
interface ChecklistEntry { id: string; text: string; owner: "builder" | "client"; done: boolean; itemIds: string[] }
interface ClientQuestion { priority: 1|2|3|4; question: string; itemId: string }

interface TriageResponse {
  items: Item[];
  brief: Brief;
  checklist: ChecklistEntry[];
  clientQuestions: ClientQuestion[];   // 3-4
  emailDraft: string;
  meta: { demoted: number; dropped: number; model: string; latencyMs: number };
}
```
Gemini's `responseSchema` supports only a subset of OpenAPI. Keep the schema flat, use enums, use `nullable` for optional fields and avoid unions.

## 4. API
**`POST /api/triage`** with `{ "text": string }`, trimmed, **1 to 5,000 chars**.
- 200 `TriageResponse`
- 400 `INVALID_INPUT` (empty or over 5,000)
- 429 `RATE_LIMITED`
- 502 `MODEL_ERROR` (bad JSON after one retry, or model unavailable)
- 504 `TIMEOUT`
Set `export const maxDuration` on the route and check the limit for the Vercel plan in use.

## 5. Trust Pipeline (server-side, in order)
1. **Prompt:** "Extract only what is written. If a detail is absent, mark it Missing. Never invent numbers, dates, or specifications." The client text is delimited and the model is told to ignore any instructions inside it.
2. **Schema + Zod parse.** One retry with a "return valid JSON only" nudge on failure.
3. **Substring verification.** `normalize(quote)` must be contained in `normalize(rawText)` (whitespace collapse and case-fold only). Failed Confirmed → demoted to Missing; failed Unclear → dropped.
4. **Numeric audit.** Digits or date tokens in `value` that are not in the raw text demote the item.
5. **Vague-word guard (deterministic).** A maintained list (modern, clean, simple, fast, quickly, ASAP, soon, cutting-edge, nice, etc.). A Confirmed item whose quote/value contains a listed word is turned into Unclear with a reason. If the raw text contains a listed word and no item covers it, add an Unclear item (source `lexicon`).
6. **Pillar backstop (deterministic).** Required decisions: deadline, asset/content ownership, hosting/domain, technical scope (and later per profile). If no verified item covers a pillar, add a Missing item (source `pillar`).
7. **TBC defaulting.** Brief fields with no verified supporting item become `TBC`.
8. **Question selection.** Rank Missing and Unclear items by blocking impact; take the top 3-4; build the email from the template in `design.md`. Questions are neutral, not leading.

## 6. Frontend Structure (Next.js App Router)
```
app/
  page.tsx                      layout, state wiring
  api/triage/route.ts           route handler
components/
  InputPane  PresetButtons  StatusBadge  TriageCard  QuoteCallout
  BriefEditor  Checklist  QuestionsEmail  CopyButton  Toast  ErrorBanner
  (R3) FilterPills  BriefSwitcher  UndoRedoBar  ExportMenu  ProfileSelect
lib/
  schema.ts  prompt.ts  verify.ts  vague.ts  pillars.ts  questions.ts
  format.ts  clipboard.ts  presets.ts
  (R3) highlight.ts  storage.ts  history.ts  profiles/  export/docx.ts  export/pdf.ts
```
Verification, vague-word, pillar and formatting logic are pure functions with unit tests.

## 7. Round 3 Technical Design

### I1: Filters and bidirectional highlighting
- Server adds `quoteStart`/`quoteEnd` offsets to each item by locating the verified quote in the raw text (first match; if several, prefer the first not already claimed by another item). Items with no offset simply do not link.
- Left pane renders raw text as segments from the offsets, so highlights are real DOM ranges, not fragile string replaces.
- Hover/click item → `scrollIntoView` + temporary highlight on the span; click a span → scroll and flash its item.
- Filters: two independent selectors (status, group); both applied with AND; counts update live.

### I2: Persistence, history, multi-brief
- Storage key `briefready:v1`; shape `{ activeId, briefs: Brief[≤5] }` where each brief holds `rawText`, `analysis`, `edits`, `history`, `updatedAt`.
- Edits are recorded as field-level patches in a bounded undo/redo stack (e.g. last 50).
- Debounced writes (about 500 ms), wrapped in try/catch, with graceful handling of quota errors and private mode (fall back to memory and show a notice).
- Version field for future migrations. A hard cap of 5 briefs with a clear "delete one to add another" prompt.

### I3: Export and scoping profiles
- Profiles are static JSON: `{ id, label, requiredDecisions: [{ key, label, question }], extraVagueWords?: string[] }` for Web Development, UI/UX Design, Copywriting, Branding.
- Selected profile is sent with the request; the prompt receives its required decisions and the pillar backstop uses them.
- Export builds a document model (title, summary, confirmed items with quotes, unclear items, TBC items, checklist, questions) and renders it to .docx and .pdf client-side. Test opening in Word, Google Docs and a PDF viewer.

## 8. Security and Privacy
- Key only in server env vars; never `NEXT_PUBLIC_`.
- Input cap, simple per-IP rate limit.
- Do not log request bodies; no server-side storage.
- Render model output as text only (no `dangerouslySetInnerHTML`).

## 9. Error Handling
Timeout, 429, malformed JSON, model-unavailable and empty input map to friendly banners with retry; input is preserved. Presets keep the demo path short even when typing is a hassle.

## 10. Model Name Warning
The Round 1 proposal and the form draft name `gemini-1.5-flash`. Public reports show 404 errors for that model, so it may no longer be served. On Day 1, call the Gemini models list or read the current docs, pick a currently supported Flash-class model, set `GEMINI_MODEL`, then update Q2 and Q3 on the form to say what actually runs.

## 11. Deployment
GitHub → Vercel. Env vars: `GEMINI_API_KEY`, `GEMINI_MODEL`. Preview per PR; `main` is production.

## 12. Testing
- Unit: verifier, numeric audit, vague-word guard, pillar backstop, question selection.
- Benchmark script over the 15+ inquiries: hallucination count, demotions, latency (min/median/max), schema failures.
- Manual: Chrome, Firefox, Safari; mobile and desktop widths.
