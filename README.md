# BriefReady

**Turn a vague, informal client message into an auditable project brief, deliverables checklist, and prioritised clarification email — without ever inventing scope.**

**Live App:** [briefready-nine.vercel.app](https://briefready-nine.vercel.app/)

---

## Why BriefReady?

Freelancers and small agencies receive messy client inquiries across email, WhatsApp, Slack, and marketplace DMs (*"need a modern, clean website ASAP"*). Standard AI summaries often **hallucinate** missing details—inventing page counts, deadlines, budgets, or tech stacks—leading to costly scope disputes later.

**BriefReady** enforces one strict rule: **never invent, missing = `TBC` (To Be Confirmed).** Every confirmed requirement must carry a verbatim quote from the client's message, and anything unverified is automatically demoted or flagged.

---

## Key Features

- **5,000-Character Intake & One-Click Presets:** Paste any client inquiry (up to 5,000 characters) or test immediately using 4 built-in presets (*Vague Website Request*, *Rushed Redesign*, *Login Portal*, *Payment Integration*).
- **3-Status Triage (`Confirmed` / `Unclear` / `Missing`):** Separates explicit facts (with exact client quotes), subjective wording (`modern`, `clean`, `ASAP`), and omitted decisions.
- **Editable Project Brief with `TBC` Chips:** Click any red `TBC` chip to fill in confirmed details inline; clearing a field reverts it to `TBC`.
- **Two-Group Deliverables Checklist:** Organised into **You deliver** and **Client provides**, with live completion counts, checkboxes, and add/remove controls.
- **Prioritised Client Questions & Email Draft:** Ranks the top 3–4 blocking gaps and drafts a polite, non-leading clarification email you can edit and copy in one click.
- **Responsive & Accessible:** Two-column desktop workspace, sticky mobile action bar, keyboard-navigable tabs, and branded 404/error pages.

---

## Anti-Hallucination Pipeline

Every `POST /api/triage` request runs a single-call AI extraction followed by deterministic server-side verification:

| Step | Stage | What It Does | File |
| :--- | :--- | :--- | :--- |
| 1 | **AI Extraction** | Single Gemini Flash call (`temperature: 0.1`) with strict JSON `responseSchema` and `<CLIENT_INQUIRY>` prompt-injection delimiters, plus retry/fallback. | [`lib/gemini.ts`](lib/gemini.ts), [`lib/prompt.ts`](lib/prompt.ts) |
| 2 | **Schema Validation** | Validates input and model output against shared Zod schemas. | [`lib/schema.ts`](lib/schema.ts) |
| 3 | **Verbatim Quote Check** | Normalises whitespace/casing and verifies every `Confirmed` or `Unclear` quote exists verbatim in the raw text; unverified items are demoted or dropped. | [`lib/verify.ts`](lib/verify.ts) |
| 4 | **Numeric & Date Audit** | Ensures numbers and month/day tokens in `Confirmed` values actually appear in the client's text. | [`lib/verify.ts`](lib/verify.ts) |
| 5 | **Vague-Word Guard** | Deterministically flags subjective terms (`modern`, `clean`, `simple`, `fast`, `quickly`, `ASAP`, `soon`, `cutting-edge`, etc.) as `Unclear`. | [`lib/vague.ts`](lib/vague.ts) |
| 6 | **Pillar Backstop** | Guarantees essential decisions (**Deadline**, **Content & assets**, **Hosting & domain**, **Technical scope**) are flagged `Missing` if unconfirmed. | [`lib/pillars.ts`](lib/pillars.ts) |
| 7 | **`TBC` & Questions** | Defaults unsupported brief fields to `TBC`, deduplicates blockers by category, and builds 3–4 neutral questions + an email draft. | [`lib/questions.ts`](lib/questions.ts) |

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict)
- **Styling:** Tailwind CSS v4
- **Validation:** Zod v4
- **AI:** Google Gemini API (`GEMINI_MODEL` with `GEMINI_FALLBACK_MODEL` fallback)
- **Security & Hosting:** Vercel, Content Security Policy & security headers ([`next.config.ts`](next.config.ts)), per-IP sliding-window rate limiting ([`lib/rate-limit.ts`](lib/rate-limit.ts))

---

## Run Locally

1. **Install dependencies:**
   ```bash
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
components/             # UI components (InputPane, TriagePreview, BriefEditor, Checklist, etc.)
lib/                    # Verification pipeline, schemas, rate limiter, and unit tests
docs/test-messages.md   # Sample messy client inquiries for testing
docs br/                # Product, architecture, and design documentation
```

---

## Documentation & Test Inquiries

- **Product Requirements:** [docs br/prd.md](docs%20br/prd.md)
- **Architecture:** [docs br/architecture.md](docs%20br/architecture.md)
- **Design Spec:** [docs br/design.md](docs%20br/design.md)
- **Sample Test Inquiries:** [docs/test-messages.md](docs/test-messages.md)

---

## Privacy & Terms

BriefReady has no user accounts, no database, and does not store submitted client text on our servers or in browser storage/cookies. Submitted text is sent to Google's Gemini API solely to generate your brief. See [/privacy](https://briefready-nine.vercel.app/privacy), [/terms](https://briefready-nine.vercel.app/terms), and [/cookies](https://briefready-nine.vercel.app/cookies) on the live site.

---

## Team — Elite Techies

- **Gagan Gupta** — Product, QA & Synthesis
- **Prateeksha Amancha** — Frontend & UX
- **Siri Kanukuntla** — Backend & Extraction

---

## License

Licensed under the [MIT License](LICENSE).
