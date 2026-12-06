# BriefReady: Project Memory

Living context file. Read this first at the start of every working session (human or AI assistant). Update it whenever a decision changes. Keep entries short. Version 2.0, 5 Dec 2026.

## Project Snapshot
- **Product:** BriefReady, intake disambiguation tool for freelancers. Turns vague client inquiries into an auditable brief, checklist and 3-4 prioritised client questions. Never invents; unstated = TBC.
- **Team:** elite techies. Gagan Gupta (leader, Product/QA/Synthesis), Prateeksha Amancha (Frontend/UX), Siri Kanukuntla (Backend/Extraction).
- **Docs:** `prd.md`, `architecture.md`, `rules.md`, `design.md`, `tasks.md`, this file.

## Timeline (IST)
| Round | Window | Focus |
|---|---|---|
| 1 | 3 Dec 09:00 to 4 Dec 18:00 | Proposal (done) |
| 2 | 5 Dec 10:00 to 8 Dec 10:00 | 72-hour MVP + submission form |
| 3 | 11 Dec 23:59 to 14 Dec 23:59 | Three improvements + polish |

## Settled Decisions
1. Single-call extraction, JSON schema mode, temperature 0.1.
2. Stack: Next.js 16 App Router + TypeScript + Tailwind; route `/api/triage`; Vercel; Gemini (`GEMINI_MODEL=gemini-3.5-flash-lite`, fallback `GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite`).
3. Input limit 5,000 characters. Client email has 3-4 questions.
4. Three statuses: Confirmed (needs verbatim quote), Unclear, Missing (shown as TBC).
5. Server verifies every quote as a substring; failures demoted or dropped. Numeric audit, deterministic vague-word list, deterministic pillar backstop on top of the LLM.
6. No accounts, no database. Round 2 state is in memory; `localStorage` arrives in Round 3 (I2).
7. Human in the loop: the app never sends anything.
8. Presets are in Round 2 (pulled forward).
9. **Round 3 improvements (final):**
   - I1: filter pills by category group and status + bidirectional quote highlighting
   - I2: autosave + undo/redo + up to 5 saved briefs
   - I3: .docx/.pdf export + scoping profiles (Web Dev, UI/UX, Copywriting, Branding)

## Round 2 Features Claimed on the Form (must all work live)
1. Paste input up to 5,000 chars
2. Single-stage Confirmed/Unclear/Missing triage
3. Verbatim quote display for Confirmed items
4. Vague-word detection with rationale
5. Omission audit (deadline, assets, hosting, technical scope)
6. Editable brief with TBC
7. Builder/client checklist
8. Client email with 3-4 questions
9. One-click copy with confirmation
10. Sample presets

## Known Gaps to Disclose on the Form (Q4)
- Table/CSV pastes can confuse the parser (confirm exact behaviour in testing)
- No quote-to-source highlighting (R3 I1)
- No PDF/Word export (R3 I3)
- No saved session on refresh (R3 I2). Not yet on the form draft: add it.

## Claims to Verify Before Submitting
The form draft contains statements that must be backed by our own measurements or reworded:
- "under 2.5 seconds" latency and "100% schema reliability" → fill from the benchmark log
- "chaining doubled latency to 8+ seconds" → only if we actually tried a chain; otherwise say it was a design decision
- "early user testing" → only if it happened
- Model name → updated to `gemini-3.5-flash-lite` (verify form Q2/Q3 matches)

## Open Questions
- [x] **Gemini model:** Selected `gemini-3.5-flash-lite` (`GEMINI_MODEL=gemini-3.5-flash-lite`, fallback `gemini-3.1-flash-lite`); update the form to match.
- [ ] Vercel plan function time limit vs `maxDuration`.
- [ ] Rate-limit approach (in-memory vs none for MVP).
- [ ] PDF library for R3 (`pdfmake` vs `@react-pdf/renderer`).
- [ ] Who besides Gagan has Vercel and form access for Mon/Tue (exam week for Gagan).

## Benchmark Log (fill after each run)
| Date | Inquiries | Hallucinated Confirmed | Demoted | Schema failures | Latency min / median / max | Notes |
|---|---|---|---|---|---|---|
| | | | | | | |

## Known Issues / Gotchas
_(none yet)_

## Decision Log
| Date | Decision | Why | Owner |
|---|---|---|---|
| 5 Dec 2026 | Generated first doc set | Shared context for Round 2 | Gagan |
| 5 Dec 2026 | Aligned docs to submission form: Next.js, `/api/triage`, 5,000 chars, 3-4 questions, presets in R2, new R3 improvements | Form answers drafted; docs must match what we claim | Gagan |
| 5 Dec 2026 | Added vague-word list and pillar backstop | Make claimed features deterministic, not model-dependent | Siri / Gagan |

## Working Agreements
- Short daily sync; evening check on schema and benchmark.
- Merge freeze 2 hours before each deadline.
- Schema or prompt changes announced in team chat first.
- Form text changes whenever the product changes: update the form draft in the same PR as the code.

## Handy Links
- Repo: _TBD_ · Live URL: _TBD_ · Vercel project: _TBD_ · Submission form: _TBD_
