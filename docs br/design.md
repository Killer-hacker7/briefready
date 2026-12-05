# BriefReady: Design

Version 2.0 (5 Dec 2026). Round tags: **R2** ships by 8 Dec, **R3** is Improvements 1-3.

## 1. Principles
1. **Trust through traceability:** every claim points back to the client's words.
2. **Calm and scannable:** neutral surfaces; colour reserved for status.
3. **Zero friction:** one screen, one primary action, presets for instant demos.
4. **Editable everywhere:** the user is the author; the AI is a copilot.

## 2. Visual Language
| Token | Value | Use |
|---|---|---|
| `--bg` | #F8FAFC | Page |
| `--surface` | #FFFFFF | Cards and panes |
| `--border` | #E2E8F0 | Dividers |
| `--text` | #0F172A | Primary text |
| `--muted` | #64748B | Secondary text |
| `--accent` | #4F46E5 | Buttons, focus ring |
| `--confirmed` | #16A34A on #DCFCE7 | Confirmed |
| `--unclear` | #B45309 on #FEF3C7 | Unclear |
| `--missing` | #DC2626 on #FEE2E2 | Missing |

Typography: Inter (UI), JetBrains Mono (quotes). Scale 12/14/16/20/28. 4 px grid, card radius 12, button radius 8. Dark mode optional, only if time permits in R3.

## 3. Layout

### Desktop (≥ 768 px)
```
┌─────────────────────────────────────────────────────────────────────────┐
│ BriefReady     [Presets ▾]      (R3: [Brief 1 ▾] [Profile ▾] [↶][↷] [Export ▾]) │
├──────────────────────────────┬──────────────────────────────────────────┤
│ CLIENT REQUEST   0/5000      │ TRIAGE                                   │
│ ┌──────────────────────────┐ │ (R3: status pills + group pills)         │
│ │ pasted text              │ │ 🟢 Confirmed · Deliverable               │
│ │ (R3: quotes highlighted) │ │    Landing page for bakery               │
│ │                          │ │    ❝ "a landing page for my bakery" ❞    │
│ └──────────────────────────┘ │ 🟡 Unclear · Design  "modern" - why      │
│ [ Analyse request ]          │ 🔴 Missing · Deadline  TBC               │
├──────────────────────────────┴──────────────────────────────────────────┤
│ [ Brief ]  [ Checklist ]  [ Client questions ]                 [ Copy ] │
└─────────────────────────────────────────────────────────────────────────┘
```

### Mobile (< 768 px)
Single column: input → Analyse → triage cards → tabs (Brief / Checklist / Questions) with a sticky Copy button. R3 controls collapse into a menu.

## 4. Components
| Component | Round | Behaviour |
|---|---|---|
| InputPane | R2 | Textarea with live character counter, hard stop at 5,000 |
| PresetButtons | R2 | "Vague Website Request", "Rushed Redesign", "Login Portal", "Payment Integration"; load text and run triage in one click |
| StatusBadge | R2 | Pill with icon + label |
| TriageCard | R2 | Badge, label, quote or reason; compact, expandable |
| QuoteCallout | R2 | Left-bordered mono block showing the verbatim quote |
| BriefEditor | R2 | Content-editable fields; TBC shown as a red-tinted chip you can click and type over |
| Checklist | R2 | "You deliver" and "Client provides" groups; checkboxes; add/remove |
| QuestionsEmail | R2 | 3-4 numbered priority questions plus editable email draft |
| CopyButton + Toast | R2 | Copies formatted Markdown; icon changes to a check for 2 s; `aria-live="polite"` |
| ErrorBanner | R2 | Plain-language message and Retry; input preserved |
| FilterPills | R3 (I1) | Two rows: status (All/Confirmed/Unclear/Missing) and group (Deliverables/Timeline/Assets/Technical Scope), with counts, combined with AND |
| QuoteHighlight | R3 (I1) | Highlighted span in the input pane; hover/click on card ↔ span, scroll and flash |
| BriefSwitcher | R3 (I2) | Dropdown of up to 5 saved leads: rename, duplicate, delete, "New brief" disabled at 5 with explanation |
| UndoRedoBar | R3 (I2) | Undo/redo for brief field edits; keyboard Ctrl/Cmd+Z and Shift+Z within the editor |
| SaveIndicator | R3 (I2) | "Saved just now" or a notice when storage is unavailable |
| ProfileSelect | R3 (I3) | Web Development / UI/UX Design / Copywriting / Branding; changes which decisions the omission audit checks |
| ExportMenu | R3 (I3) | "Download .docx", "Download .pdf"; includes brief, checklist, questions and the quote evidence |

## 5. States
- **Empty:** short explanation of the three badges, presets prominent.
- **Loading:** skeleton cards and "Reading the request…" (no fake percentages).
- **Success:** results fade in; focus moves to the triage heading.
- **Error:** inline banner with Retry.
- **Over limit:** counter turns red at 5,000, extra text is blocked, and a one-line message explains the limit.
- **Short input:** gentle hint to add more detail.
- **R3 empty workspace:** new brief starts from the empty state; last-used brief reopens on load.

## 6. Content and Tone
- Buttons: "Analyse request", "Copy brief", "Copy checklist", "Copy questions".
- Missing items always say **TBC**, never "N/A" or a guess.
- Client email template:
  > Hi [Name], thanks for reaching out about [project as stated]. To give you an accurate quote, could you help me with a few quick details?
  > 1. …
  > 2. …
  > 3. …
  > Once I have these, I can send a clear proposal. Thanks!

## 7. Export Document Layout (R3, I3)
1. Title and date, project summary (as stated by client, otherwise TBC).
2. Confirmed requirements, each with the client's quote.
3. Unclear items with the reason.
4. Missing/TBC items.
5. Deliverables checklist (builder / client).
6. Clarification questions.
Clean, print-safe styling, one accent colour, status shown with icon plus text so it survives black-and-white printing. No invented content in any section.

## 8. Accessibility
Contrast ≥ 4.5:1; icon plus text on badges; full keyboard path; visible focus ring; labelled inputs; `aria-live` toasts; respect `prefers-reduced-motion`. Highlights (R3) must not rely on colour alone (add an underline).

## 9. Motion
150-200 ms fades and slides; toast and copy-icon swap; brief flash when scrolling to a highlighted quote. Nothing decorative.

## 10. Wireframe Checklist
Desktop split view, mobile stacked view, empty, loading, error, over-limit, copy toast, and for R3: filter pills, highlighted input, brief switcher, export menu.
