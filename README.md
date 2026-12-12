# BriefReady

**Turn a vague, informal client message into an auditable project brief, deliverables checklist, and prioritised clarification email — without ever inventing scope.**

**Live App:** [briefready-nine.vercel.app](https://briefready-nine.vercel.app/)

[SCREENSHOT: BriefReady main workspace with highlighted inquiry and triage cards]

---

## Why BriefReady?

Freelancers and small agencies receive messy client inquiries across email, WhatsApp, Slack, and marketplace DMs (*"need a modern, clean website ASAP"*). Standard AI summaries often **hallucinate** missing details—inventing page counts, deadlines, budgets, or tech stacks—leading to costly scope disputes later.

**BriefReady** enforces one strict rule: **never invent, missing = `TBC` (To Be Confirmed).** Every confirmed requirement must carry a verbatim quote from the client's message, and anything unverified is automatically demoted or flagged.

---

## Features

- **5,000-Character Intake & One-Click Presets:** Paste any client inquiry (up to 5,000 characters) or test immediately using 4 built-in presets (*Vague Website Request*, *Rushed Redesign*, *Login Portal*, *Payment Integration*).
- **Project Profiles (`General`, `Web Dev`, `UI/UX`, `Copywriting`, `Branding`):** Tailors both the Gemini system prompt checklist and the deterministic pillar backstop to discipline-specific essentials.
- **3-Status Triage (`Confirmed` / `Unclear` / `Missing`):** Separates explicit facts (with exact client quotes), subjective wording (`modern`, `clean`, `ASAP`), and omitted decisions.
- **Bidirectional Quote Highlighting:** Resolves `quoteStart`/`quoteEnd` character offsets in the analysed inquiry; hovering or clicking a triage card or checklist item highlights and scrolls to its source phrase (and vice versa). Editing the input clears highlights so stale text is never highlighted.
- **Status & Group Filters (`FilterBar`):** AND-combined Status (`Confirmed`, `Unclear`, `Missing`) and Group (`Deliverables`, `Timeline`, `Assets`, `Technical Scope`, `Other`) pills with live counts, `Clear filters`, and an empty state.
- **Editable Project Brief & Two-Group Checklist:** Click any red `TBC` chip to fill in confirmed details inline; manage **You deliver** and **Client provides** checklist items with live completion counts.
- **In-Memory Undo / Redo:** Per-field patch history (capped at 50 entries, 500 ms typing grouping) with **Undo** / **Redo** buttons and `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` shortcuts scoped to the brief editor and checklist.
- **Debounced Local Autosave & Multi-Brief Switcher:** Saves up to 5 briefs, drafts, active filters, and selected profile to browser `localStorage` under `briefready:v1` (500 ms debounce), with New, Rename, and Delete (with confirmation).
- **Client-Side Word (`.docx`) & PDF Export:** Lazy-loads `docx` and `jspdf` on demand to export clean, markdown-free documents directly in the browser from both the desktop output panel and mobile action bar.
- **Prioritised Client Questions & Email Draft:** Ranks the top 3–4 blocking gaps and drafts a polite, non-leading clarification email you can edit and copy in one click.

[SCREENSHOT: FilterBar, BriefSwitcher, and Export dropdown in action]

---

## Round 3 Improvements

1. **Verification & API Reliability:** Hardened whole-token budget/number auditing (`auditBriefNumbers`), category-level triage card deduplication (`dedupeItemsByCategory`), 25 s `AbortController` per-attempt timeouts with 1 retry + immediate `gemini-3.1-flash-lite` failover, `429` wait-time messaging, and client-side `AbortController` request cancellation.
2. **Auditability & Navigation:** Added server-computed `quoteStart`/`quoteEnd` character offsets, bidirectional inquiry quote highlighting in `InputPane`, and AND-combined Status/Group filtering in `FilterBar`.
3. **Productivity & Workflow Persistence:** Added debounced `localStorage` autosave (`briefready:v1`), a 5-brief `BriefSwitcher` with migration, in-memory per-field Undo/Redo (`Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z`), 4 static project profiles, and lazy-loaded browser-side `.docx`/`.pdf` exports.

---

## Architecture

Every `POST /api/triage` request runs a single-call AI extraction followed by deterministic server-side verification:

| Step | Stage | What It Does | File |
| :--- | :--- | :--- | :--- |
| 1 | **AI Extraction** | Single Gemini Flash call (`temperature: 0.1`) with profile-aware system prompt, strict JSON `responseSchema`, `<CLIENT_INQUIRY>` delimiters, 25 s timeout, and retry/fallback. | [`lib/gemini.ts`](lib/gemini.ts), [`lib/prompt.ts`](lib/prompt.ts), [`lib/profiles.ts`](lib/profiles.ts) |
| 2 | **Schema Validation** | Validates input (1–5,000 chars, valid `profile`) and model output against shared Zod schemas. | [`lib/schema.ts`](lib/schema.ts) |
| 3 | **Verbatim Quote Check** | Normalises whitespace/casing and verifies every `Confirmed` or `Unclear` quote exists verbatim in the raw text; unverified items are demoted or dropped. | [`lib/verify.ts`](lib/verify.ts) |
| 4 | **Numeric & Date Audit** | Ensures numbers and month/day tokens in `Confirmed` values and brief fields actually appear as whole tokens in the client's text. | [`lib/verify.ts`](lib/verify.ts) |
| 5 | **Vague-Word Guard** | Deterministically flags subjective terms (`modern`, `clean`, `simple`, `fast`, `quickly`, `ASAP`, `soon`, `cutting-edge`, etc.) as `Unclear`. | [`lib/vague.ts`](lib/vague.ts) |
| 6 | **Pillar Backstop & Dedupe** | Guarantees base + profile-specific pillars are flagged `Missing` if unconfirmed and deduplicates cards by category. | [`lib/pillars.ts`](lib/pillars.ts) |
| 7 | **Offsets, `TBC` & Questions** | Resolves `quoteStart`/`quoteEnd` offsets, defaults unsupported brief fields to `TBC`, and builds 3–4 neutral questions + an email draft. | [`lib/verify.ts`](lib/verify.ts), [`lib/questions.ts`](lib/questions.ts) |

### Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict)
- **Styling:** Tailwind CSS v4
- **Validation & Testing:** Zod v4, Vitest v4
- **AI:** Google Gemini API (`GEMINI_MODEL` with `GEMINI_FALLBACK_MODEL` fallback)
- **Exports:** `docx` and `jspdf` (dynamically imported in browser)
- **Security & Hosting:** Vercel, Content Security Policy & security headers ([`next.config.ts`](next.config.ts)), per-IP sliding-window rate limiting ([`lib/rate-limit.ts`](lib/rate-limit.ts))

---

## Run Locally

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/Killer-hacker7/briefready.git
   cd briefready
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and add your Google Gemini API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite
   ```
   *(Server-side only — never prefix with `NEXT_PUBLIC_`.)*

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Testing

Run the full verification suite locally:

```bash
npm run lint          # ESLint checks
npx tsc --noEmit      # Strict TypeScript typecheck
npm test              # 54 unit tests across 10 files in lib/ (Vitest)
npm run build         # Production Next.js build
```

For manual end-to-end journey testing, run `npm run dev` and test with the 4 built-in presets or the 15 synthetic inquiries in [`docs/test-messages.md`](docs/test-messages.md) (covering preset triage, quote highlight click/scroll, `FilterBar` AND-filtering, multi-brief `BriefSwitcher` 5-brief limit + refresh persistence, `Ctrl/Cmd+Z` undo/redo, profile switching, and Word/PDF export).

---

## Project Structure

```text
app/
  api/triage/route.ts   # POST /api/triage (rate limit, validation, Gemini + verification)
  cookies/page.tsx      # Cookie & Local Storage Notice
  privacy/page.tsx      # Privacy Policy
  terms/page.tsx        # Terms & Conditions
  error.tsx             # Client error boundary
  not-found.tsx         # Branded 404 page
  page.tsx              # Main workspace page
components/             # UI components (InputPane, TriagePreview, FilterBar, BriefSwitcher, BriefEditor, Checklist, ExportMenu, etc.)
hooks/                  # useUndoRedo in-memory patch history hook
lib/                    # Verification pipeline, profiles, storage, export, schemas, rate limiter, and unit tests
docs/test-messages.md   # 15 synthetic client inquiries for testing
docs br/                # Product, architecture, and design documentation
```

---

## Roadmap

- Custom user-defined project profiles and checklist templates
- Optional shareable read-only brief links (without requiring accounts)
- Diff view when re-analysing an edited client inquiry

---

## Documentation & Test Inquiries

- **Product Requirements:** [docs br/prd.md](docs%20br/prd.md)
- **Architecture:** [docs br/architecture.md](docs%20br/architecture.md)
- **Design Spec:** [docs br/design.md](docs%20br/design.md)
- **Sample Test Inquiries:** [docs/test-messages.md](docs/test-messages.md)

---

## Privacy & Terms

BriefReady has no user accounts, no database, and does not store submitted client text on our servers. Up to 5 saved briefs, drafts, filters, and profile settings are stored locally in your browser's `localStorage` under `briefready:v1` and are never sent to our servers except the inquiry text you explicitly submit to `/api/triage` (which is forwarded to Google's Gemini API to generate your brief). See [/privacy](https://briefready-nine.vercel.app/privacy), [/terms](https://briefready-nine.vercel.app/terms), and [/cookies](https://briefready-nine.vercel.app/cookies) on the live site.

---

## Team — Elite Techies

- **Gagan Gupta** — Product, QA & Synthesis
- **Prateeksha Amancha** — Frontend & UX
- **Siri Kanukuntla** — Backend & Extraction

---

## License

Licensed under the [MIT License](LICENSE).
