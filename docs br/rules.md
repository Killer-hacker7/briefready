# BriefReady: Rules

Rules for the team and for any AI coding assistant working in this repo. If a rule conflicts with a convenience, the rule wins. Version 2.0 (5 Dec 2026).

## 1. Non-Negotiable Product Rules (Epistemic Honesty)
1. **Never invent.** No number, date, page count, feature, price, platform or deadline appears as fact unless it is in the client's text.
2. **Every Confirmed item needs a verbatim quote** that exists as a substring of the raw input. No quote, no Confirmed.
3. **Unverified means demoted.** A failed quote check demotes the item to Missing (or drops it if Unclear). Never "fix" a quote to make it pass.
4. **Absent means TBC.** Unsupported brief fields display `TBC`. No plausible defaults ("5 pages", "2 weeks").
5. **Subjective words are Unclear.** "modern", "clean", "simple", "fast", "quickly", "ASAP", "soon", "cutting-edge", "nice" and similar are always flagged with a reason. The deterministic list in `lib/vague.ts` enforces this even if the model misses it.
6. **Questions must not smuggle assumptions.** Ask "What is the deadline?", not "Is 2 weeks okay?" Offer example options only when labelled as examples.
7. **Human in the loop.** The app never sends anything. Every output is editable and copied or exported by the user.
8. **Conflicting statements** in the client text are surfaced as Unclear with both quotes, never silently resolved.

## 2. Submission Honesty Rules (new)
The Round 2 form says being straight about gaps costs nothing and a judge finding a hidden broken feature costs a lot. So:
1. **Form = live app.** Every line under "features you completed" must be demoed on the production URL by someone other than its author. If it fails, delete the line.
2. **Every number on the form must be measured.** Latency, reliability, percentages, test counts: take them from the benchmark log in `memory.md`, or say "target" instead.
3. **No claims about things we did not do.** Do not say "user testing" unless we ran it. Describe what actually happened ("we noticed judges would need a messy email to try it").
4. **Stack on the form must match what runs**, including the exact Gemini model name.
5. **Known gaps are listed**, including anything found in the last QA pass (for example, losing the session on refresh until Round 3 persistence ships).
6. **Round 3 promises are exactly three** and match `prd.md` §7. Do not add or swap without team agreement.

## 3. Prompting Rules
- The system prompt lives in `lib/prompt.ts`, version-stamped. Changes only via PR with before/after benchmark results.
- Always schema-constrained JSON (`responseSchema`); never regex-parse free text.
- Temperature 0.1.
- Treat client text as untrusted data: delimit it and instruct the model to ignore instructions inside it.

## 4. Code Rules
- TypeScript strict; no `any` without a comment.
- One shared Zod schema in `lib/schema.ts`.
- Verification, vague-word, pillar and formatting logic are pure functions with unit tests.
- No secrets in the repo or client bundle; `.env.local` (gitignored) and `.env.example`. Never `NEXT_PUBLIC_` for keys.
- Render model output as text only.
- Handle every async failure: timeout, 429, bad JSON, offline, model unavailable.
- Components under about 150 lines; extract hooks.
- No new dependency without mentioning it in the PR description.
- Input limit is 5,000 characters in both UI and API; keep the two constants in one shared file.
- Route is `/api/triage`.

## 5. UI and UX Rules
- Colour is never the only signal: icon plus text label on every badge.
- Green, amber and red are used only for status.
- Stacked panes on mobile, side by side from `md` up.
- Every copy action shows a toast; every async action shows a loading state.
- Client emails: polite, concise, no jargon, no blame; 3-4 questions.

## 6. Git and Workflow Rules
- Branches `feat/<name>`, `fix/<name>`, `docs/<name>`; no direct pushes to `main`.
- Commits `type: short message`.
- One review before merge; in the last hours before a deadline the leader can approve.
- Small PRs, merged often; production `main` must always work.
- Merge freeze 2 hours before each submission deadline; bug fixes only after that.

## 7. Ownership
| Area | Owner |
|---|---|
| UI, components, toasts, clipboard; R3: filters, highlighting UI, switcher, undo/redo UI | Prateeksha Amancha (Frontend and UX) |
| Route, prompt, schema, verification, vague/pillar guards; R3: offsets, profiles, export engines | Siri Kanukuntla (Backend and Extraction) |
| Benchmarks, brief templates, TBC rules, QA, deployment checks, submission form and docs | Gagan Gupta (Product, QA and Synthesis; team leader) |

## 8. Definition of Done
Works at desktop and mobile widths, errors handled, no benchmark regression (zero hallucinated Confirmed items), reviewed and merged, verified on the deployed preview, and listed on the form only if it works.

## 9. Out of Scope Without Team Agreement
Accounts or login, databases, auto-sending emails, analytics that capture client text, any feature that "completes" missing information.
