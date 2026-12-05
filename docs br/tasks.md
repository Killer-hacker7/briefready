# BriefReady: Tasks

Version 2.0 (5 Dec 2026, afternoon). Legend: **[FE]** Prateeksha · **[BE]** Siri · **[PM]** Gagan · **[ALL]** whole team.
Status: `[ ]` todo · `[~]` in progress · `[x]` done.

**Scheduling note:** Gagan's semester exams start Mon 7 Dec, so [PM] work is front-loaded to Sat and Sun. Deployment access (Vercel, env vars, form login) should be shared with a second member by end of Sunday so Monday/Tuesday submission does not depend on one person.

---
## Round 1 ✅ submitted (3-4 Dec)
- [x] Proposal, roles, benchmark seed, schema draft, wireframes

---
## Round 2: 72-Hour MVP Sprint (Sat 5 Dec 10:00 to Tue 8 Dec 10:00)
**Goal:** live link where Paste → triage → editable brief and client questions works, with exactly the 10 features claimed on the form (`prd.md` §6).

### Day 1: Sat 5 Dec (foundation)
- [ ] [ALL] GitHub repo, branch rules, `.env.example`, README stub, shared `lib/constants.ts` (5,000-char limit)
- [ ] [FE] Scaffold Next.js 14 (App Router) + TypeScript + Tailwind; design tokens
- [ ] [FE] Split-pane layout (responsive), `InputPane` with counter, `StatusBadge`
- [ ] [BE] `app/api/triage/route.ts` with validation, error codes, `maxDuration`
- [ ] [BE] **Pick the current Gemini Flash model**, set `GEMINI_MODEL`, confirm a JSON-schema call works
- [ ] [BE] Final Zod schema in `lib/schema.ts` (flat, Gemini-compatible)
- [ ] [PM] Expand benchmark set to 15+ inquiries (vague, short, conflicting, long, table-like, injection attempt)
- [ ] [PM] Write the vague-word list (`lib/vague.ts` content) and pillar list (`lib/pillars.ts` content)
- [ ] [ALL] First Vercel deploy with the health check and env vars

### Day 2: Sun 6 Dec (core intelligence)
- [ ] [BE] System prompt with negative constraints and injection guard
- [ ] [BE] Verifier, numeric audit, vague-word guard, pillar backstop, TBC defaulting
- [ ] [BE] Question selection (3-4) and email draft
- [ ] [BE] Timeout and one retry
- [ ] [FE] Connect `/api/triage`; loading and error states
- [ ] [FE] `TriageCard`, `QuoteCallout` (display only; highlighting is R3)
- [ ] [PM] Brief template and TBC rules; email template; presets text (4 presets covering all three badges)
- [ ] [PM] Run benchmark; log hallucinations, demotions, over-flagging and **latency** in `memory.md`
- [ ] [ALL] Evening sync: schema frozen

### Day 3: Mon 7 Dec to Tue 8 Dec 10:00 (editable output and ship)
- [ ] [FE] `BriefEditor` (TBC chips), `Checklist` (two groups)
- [ ] [FE] `QuestionsEmail`, `CopyButton`, `Toast`, `PresetButtons`
- [ ] [FE] Mobile pass
- [ ] [PM] Anti-hallucination audit on the full benchmark; target 0 false Confirmed
- [ ] [PM] Table/CSV paste test: record exactly what goes wrong (feeds "does not work yet")
- [ ] [ALL] Production deploy; verify env vars; run all 4 presets on the live URL
- [ ] [PM] **Form claim audit** (see below)
- [ ] [ALL] **Freeze ~08:00 Tue 8 Dec; submit before 10:00**

### Form claim audit (do before submitting)
- [ ] Each of the 10 feature lines demoed on production by someone other than its builder; delete any that fail
- [ ] Q2: exact model name matches `GEMINI_MODEL`; temperature 0.1; endpoint named `/api/triage`; 5,000-char limit correct
- [ ] Q2/Q3: replace latency and reliability numbers ("under 2.5 seconds", "100% schema reliability", "8+ seconds" for a chained approach) with figures from the benchmark log, or soften to what we can show
- [ ] Q3: "early user testing" only if it happened; otherwise reword to what actually led to presets
- [ ] Q3: add a line that the Round 3 improvements were re-scoped (filters/toasts, autosave and presets from Round 1 → the three on the form), and why
- [ ] Q4: add "work is not saved on refresh until Round 3", plus anything else QA found
- [ ] Q5-Q7 match `prd.md` §7 word for word in intent

**Round 2 exit criteria:** a stranger opens the live URL, clicks a preset, sees badges, edits the brief and copies the client email with no errors.

---
## Round 3: 72-Hour Finalisation (Fri 11 Dec 23:59 to Mon 14 Dec 23:59 IST)
Build order: I1 → I2 → I3 (I3 is the largest). Start I3's profile JSON on Day 1 of R3 in parallel with I1.

### Improvement 1: Interactive categorisation and bidirectional highlighting
- [ ] [BE] Add `quoteStart`/`quoteEnd` offsets from the verified quote; handle repeated phrases
- [ ] [BE] Category → group mapping (Deliverables / Timeline / Assets / Technical Scope / Other)
- [ ] [FE] `FilterPills` (status + group, AND logic, live counts)
- [ ] [FE] Segment-rendered input pane with highlights; hover/click ↔ scroll and flash both directions
- [ ] [FE] Keyboard access and non-colour cue on highlights
- [ ] [PM] Test with 500+ word emails, repeated phrases, quotes spanning line breaks

### Improvement 2: Persistence, history, multi-brief
- [ ] [FE] `storage.ts`: `briefready:v1`, debounce, try/catch, quota and private-mode fallback
- [ ] [FE] `history.ts`: field-level undo/redo stack (bounded), keyboard shortcuts
- [ ] [FE] `BriefSwitcher`: create, rename, duplicate, delete, 5-brief cap with message
- [ ] [FE] Restore last-active brief on load; "Clear all" with confirmation
- [ ] [PM] Test: refresh mid-edit, two tabs, storage full, private window, corrupted JSON, 6th brief

### Improvement 3: Export suite and scoping profiles
- [ ] [BE] Profile JSON for Web Development, UI/UX Design, Copywriting, Branding (required decisions, sample questions)
- [ ] [BE] Pass profile into prompt and pillar backstop; unit-test each profile on at least 2 benchmark inquiries
- [ ] [FE] `ProfileSelect`
- [ ] [BE] Choose and wire PDF library; build document model and `.docx` generator
- [ ] [FE] `ExportMenu`; filenames use letters, digits, spaces, `. _ -` only
- [ ] [PM] Open exports in Word, Google Docs and a PDF viewer; check no invented content and that TBC items survive export

### Hardening
- [ ] [BE] Rate limit, input cap, logging without bodies, prompt edge cases (very long, mixed languages, injection)
- [ ] [PM] Full regression: benchmark, mobile and desktop, three browsers
- [ ] [PM] Final claim audit and submission pack
- [ ] [ALL] Feature freeze Sun 13 Dec night; final release before 23:59 IST Mon 14 Dec

### Cut list if time runs short (agree now, announce on the form honestly)
1. Within I3: ship .docx and .pdf with the same document model, but cut extra styling first.
2. Within I2: cut duplicate/rename on briefs before cutting undo/redo or the 5-brief cap.
3. Within I1: category group pills may ship before status+group combination polish.
Never cut an improvement silently; update the form if a sub-item changes.

---
## Backlog (post-event)
- [ ] Notion / Google Docs export
- [ ] Gmail, Slack, Upwork extensions
- [ ] Saved custom scoping profiles
- [ ] Multilingual intake
- [ ] SOW and invoicing integration
