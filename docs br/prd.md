# BriefReady: Product Requirements Document (PRD)

**Team:** elite techies | **Version:** 2.0 | **Updated:** 5 Dec 2026 | **Stage:** Round 2 (72-hour MVP sprint)
**Changes in v2.0:** aligned with the Round 2 submission form (feature list, stack, changes from proposal, known gaps) and the re-scoped Round 3 improvements.

## 1. Summary
BriefReady turns vague, informal client inquiries (email, WhatsApp, Slack, marketplace DMs) into an auditable project brief, a deliverables checklist and a short list of prioritised clarification questions. It never invents scope. Anything the client did not say is marked **TBC (To Be Confirmed)**.

## 2. Problem
- Freelancers receive incomplete requests ("Build a modern website quickly").
- **Failure mode 1: silent assumptions.** Builders guess, which leads to scope creep, unpaid revisions and unhappy clients.
- **Failure mode 2: admin overhead.** Builders spend 15-25% of their time dissecting messages and writing clarification questions before a contract is signed.

Scope: the window between the informal inquiry and a signed SOW.

## 3. Target Users
| Type | Who | Need |
|---|---|---|
| Primary | Freelance web developers, UI/UX designers, copywriters | Know exactly what was and was not specified |
| Secondary | Small agencies (2-5 people), account/project managers | Repeatable, professional intake workflow |
| Indirect | Prospective clients | Receive targeted, polite questions early |

## 4. Goals and Non-Goals
**Goals**
1. Zero hallucinated facts: every Confirmed item is backed by a verbatim quote that exists in the client text.
2. Cut intake review from 30+ minutes to under 60 seconds.
3. Zero-friction access: no sign-up, no database, no onboarding.
4. Human stays in control: every field is editable.

**Non-Goals (Round 2)**
- Authentication, accounts, cloud persistence
- Autonomous behaviour (never auto-sends emails)
- Binary export (.pdf / .docx): Round 3 Improvement 3
- Quote-to-source highlighting: Round 3 Improvement 1
- Session persistence and multiple saved briefs: Round 3 Improvement 2
- Multilingual intake, Notion/Docs export, browser extensions (future scope)

## 5. Three-Tier Taxonomy
| Badge | Name | Definition |
|---|---|---|
| 🟢 | Confirmed | Explicitly stated by the client; carries an exact quote |
| 🟡 | Unclear | Subjective or open-ended wording ("modern", "ASAP", "simple"); flagged with a reason |
| 🔴 | Missing | Essential decision not mentioned at all; labelled TBC |

## 6. Round 2 Scope: the 10 Features We Will Claim on the Form
**Rule:** the form's "features you completed" list may contain only what works on the live link. Each line below must be demoed on production before submitting. If one is not working, delete that line from the form (see `rules.md`).

| # | Feature (form wording) | Notes |
|---|---|---|
| 1 | Paste input for raw client emails, Slack messages and briefs, up to **5,000 characters** | Hard cap enforced in UI and API |
| 2 | Single-stage triage into Confirmed / Unclear / Missing | One Gemini call, JSON schema mode |
| 3 | Verbatim quote display for Confirmed items | Server-verified substring |
| 4 | Vague-word detection with clarification rationale | LLM plus a deterministic vague-word list |
| 5 | Omission audit of unstated pillars (deadline, asset ownership, hosting, technical scope) | LLM plus deterministic pillar backstop |
| 6 | Editable in-browser brief; unstated fields show TBC | Content-editable fields |
| 7 | Deliverables checklist: builder tasks vs client prerequisites | Two groups |
| 8 | Prioritised client email with **3-4** polite questions | Neutral, non-leading wording |
| 9 | One-click copy for brief, checklist and questions, with visual confirmation | Toast |
| 10 | One-click sample presets for instant demo | Moved up from Round 3 |

Supporting requirements (not claimed as separate features): dual-pane layout, status badges, graceful error/timeout handling with retry, responsive layout.

## 7. Round 3 Scope: Exactly Three Improvements (as promised on the form)
Judging in Round 3 is on exactly these three. Do not swap them without team agreement.

**Improvement 1: Interactive Triage Categorisation and Live Bidirectional Quote Highlighting**
- Filter pills by category group (Deliverables, Timeline, Assets, Technical Scope) and by status (Confirmed, Unclear, Missing).
- Hover or click on any Confirmed/Unclear item scrolls to and highlights the matching phrase in the raw input; clicking a highlight jumps back to its item.
- User value: on 500+ word emails, instant proof of where a requirement came from, and fast isolation of blockers.

**Improvement 2: Client-Side Session Persistence, Revision History and Multi-Brief Management**
- Autosave to `localStorage`; per-field undo/redo for brief edits.
- Save and switch between up to **5** concurrent client leads, no account.
- User value: no lost edits on refresh or tab close; BriefReady becomes a pre-contract workspace instead of a scratchpad.

**Improvement 3: Client-Ready Export Suite (.docx / .pdf) and Custom Scoping Profile Presets**
- Export the finalised brief, checklist and questions as styled Word and PDF documents.
- Scoping profiles (Web Development, UI/UX Design, Copywriting, Branding) tune the omission audit with domain-specific required decisions (e.g. CMS choice, brand guidelines).
- User value: from messy email to a client-ready SOW-style attachment in under 60 seconds.

## 8. Known Limitations at Round 2 Submission (form: "What does NOT work yet?")
1. **Tables and structured data:** heavily nested Markdown tables or CSV pasted into the input can make the parser treat headers as vague wording.
2. **No quote-to-source highlighting:** quotes appear as snippets; clicking does not scroll or highlight in the left pane (Round 3, Improvement 1).
3. **No PDF/Word export:** copy-to-clipboard only (Round 3, Improvement 3).
4. **No saved session:** edits and results are lost on refresh until Improvement 2 ships. Add this to the form unless autosave lands early.
5. Anything else found in the final QA pass must be added here before submitting.

## 9. Functional Requirements Index
| ID | Requirement | Priority | Round |
|---|---|---|---|
| F1 | Paste input, 1-5,000 chars | P0 | 2 |
| F2 | Single-call extraction returning schema-valid JSON | P0 | 2 |
| F3 | Dual-pane view: original text left, triage right | P0 | 2 |
| F4 | Status badges with icon + text | P0 | 2 |
| F5 | Verbatim quote shown on Confirmed and Unclear items | P0 | 2 |
| F6 | Server-side substring verification and demotion | P0 | 2 |
| F7 | Vague-word detection (LLM + deterministic list) | P0 | 2 |
| F8 | Omission audit (LLM + deterministic pillar backstop) | P0 | 2 |
| F9 | Editable brief, TBC defaulting | P0 | 2 |
| F10 | Builder / client checklist | P0 | 2 |
| F11 | Client email with 3-4 prioritised questions | P0 | 2 |
| F12 | One-click copy with toast | P0 | 2 |
| F13 | Sample presets | P0 | 2 |
| F14 | Error, timeout and retry handling | P0 | 2 |
| I1 | Category/status filters + bidirectional highlight | P0 | 3 |
| I2 | Autosave, undo/redo, up to 5 saved briefs | P0 | 3 |
| I3 | .docx/.pdf export + 4 scoping profiles | P0 | 3 |

## 10. Non-Functional Requirements
- **Honesty:** zero unverified items shown as Confirmed (enforced in code).
- **Performance:** target typical result in a few seconds. Any latency number we publish must come from the benchmark log (see `memory.md`), not from an estimate.
- **Security:** API key server-side only.
- **Privacy:** pasted text is not stored on the server and not logged; state lives in the browser.
- **Responsive:** stacked on mobile, side-by-side from `md`.
- **Accessibility:** badges use icon + text; keyboard navigable.

## 11. Changes From the Round 1 Proposal
| Change | Why |
|---|---|
| Single-call extraction (no two-model chain) | Fewer failure points and lower latency |
| No external database; browser-only state | Client inquiries can be confidential; keeps all sprint time on triage accuracy |
| Sample presets pulled forward from Round 3 into Round 2 | Judges and new users should not need a messy email to try the product |
| Deterministic vague-word list and pillar backstop added on top of the LLM | Makes vague-word detection and omission audit reliable rather than model-dependent |
| Frontend is Next.js (App Router) rather than a separate Vite app | One deploy for UI and API route on Vercel |
| **Round 3 improvements re-scoped** (was: filter pills + toasts, localStorage autosave, presets) | Presets and toasts ship in Round 2, so Round 3 now carries deeper work: highlighting, history and multi-brief, export and profiles |

## 12. Success Metrics
- 100% of Confirmed items pass substring verification across the benchmark set.
- 0 invented numbers or dates in the benchmark audit.
- A judge can use a preset and reach copied client questions in under 60 seconds.
- At least 15 benchmark inquiries pass QA before the Round 3 freeze.

## 13. Risks
| Risk | Mitigation |
|---|---|
| Model hallucination | Negative-constraint prompt, substring check, numeric audit, TBC defaulting |
| Gemini model name retired or unavailable | Model name in an env var; verify on Day 1; update form Q2/Q3 to match what actually runs |
| API latency or quota | Timeout, one retry, friendly error, presets |
| Malformed or schema-rejected JSON | Flat schema, Zod validation, one retry |
| Round 3 scope too large (three heavy improvements) | Owners named per improvement, build order I1 → I2 → I3, cut list in `tasks.md` |
| Form claims that the live app does not back up | Pre-submission claim audit (see `rules.md`) |

## 14. Milestones
- **Round 1 (3-4 Dec):** proposal submitted.
- **Round 2 (5 Dec 10:00 to 8 Dec 10:00):** deployed MVP plus form.
- **Round 3 (11 Dec 23:59 to 14 Dec 23:59 IST):** Improvements 1-3, polish, regression.

## 15. Future Scope
Notion/Google Docs export, Gmail/Slack/Upwork extensions, saved custom profiles, multilingual intake, SOW and invoicing sync.
