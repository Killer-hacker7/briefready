# BriefReady End-to-End QA Checklist (Round 3)

Verified on branch `round3/final-qa` using Vitest (`npm test` — 11 files, 60 tests) and live browser checks on `http://localhost:3000`.

| # | Journey / Edge Case | Verification Method | Status | Notes |
| :- | :--- | :--- | :--- | :--- |
| 1 | First-time experience (Desktop `1280x800`) | Browser (`http://localhost:3000`) | **Pass** | Headline (`y=82`), `"Try an example"` (`y=287`), presets (`y=315..452`), and `"Analyse request"` (`y=750..798`) are all above the `800px` fold. |
| 2 | First-time experience (Mobile `375x812`) | Browser (`http://localhost:3000`) | **Fail** | Headline (`y=66`), `"Try an example"` (`y=411`), and presets (`y=439..615`) are above the fold; `"Analyse request"` in `MobileActionBar` renders at `y=1669` (offscreen until scrolled) because the parent `.rise-enter` wrapper in `app/page.tsx` uses `transform`, creating a containing block for `position: fixed`. |
| 3 | Empty input | Browser + `lib/qa.test.ts` | **Pass** | `"Analyse request"` is `disabled` and `"Paste a request to begin."` hint is shown; `TriageRequestSchema` rejects `""`. |
| 4 | Whitespace-only input | Browser + `lib/qa.test.ts` | **Pass** | `"Analyse request"` stays `disabled` on `"   \n  "`; `TriageRequestSchema` rejects whitespace-only text. |
| 5 | Over-5,000-chars input | Browser + `lib/qa.test.ts` | **Pass** | Live counter caps at `5000/5000`, extra text is blocked with `"Character limit reached (5,000 max). Extra text is blocked."`, and `TriageRequestSchema` rejects `5001` chars. |
| 6 | CSV / table-like input | `lib/qa.test.ts` | **Pass** | Verified quote matching and `quoteStart`/`quoteEnd` offsets on Markdown/CSV table rows. |
| 7 | Pasted emoji & non-English text | `lib/qa.test.ts` + `lib/verify.test.ts` + `lib/export.test.ts` | **Pass** | Verified UTF-16 offsets (`🚀`, `á`, `₹45,000`), budget audit, and `.docx`/`.pdf` export. |
| 8 | Rapid double-click | Browser (`http://localhost:3000`) | **Pass** | Button immediately disables (`"Reading the request..."`); only 1 `POST /api/triage` request is sent. |
| 9 | Refresh mid-request | Browser (`http://localhost:3000`) | **Pass** | Reloading while `"Reading the request..."` is active returns HTTP 200 cleanly with no crash or console errors. |
| 10 | Offline / fetch failure shows Retry | `lib/qa.test.ts` + `lib/gemini.test.ts` (Browser: Blocked) | **Pass (Unit) / Blocked (Browser)** | Unit tests verify `callGeminiWithRetryAndFallback` surfaces `BUSY_ERROR_MESSAGE` on network failure; browser `ErrorBanner` renders `Retry` while preserving `inputText` (live offline emulation unsupported in `webview_browser`). |
| 11 | `localStorage` disabled (private mode) | `lib/qa.test.ts` + `lib/storage.test.ts` | **Pass** | `loadMultiBriefStore(null)` returns `null` and `saveMultiBriefStore(store, null)` returns `{ ok: true }` without throwing. |
| 12 | Preset triage, quote highlights, `FilterBar`, & edit clearing | Browser (`http://localhost:3000`) | **Pass** | Verified across 3 presets (`Vague Website Request`, `Rushed Redesign`, `Login Portal`), bidirectional quote ↔ card/checklist highlight & scroll, AND-combined filters, `"No items match these filters"`, and stale-edit clearing. |
| 13 | Multi-brief switcher (5 limit, rename, delete, refresh) | Browser (`http://localhost:3000`) + `lib/storage.test.ts` | **Pass** | Created 5 briefs, verified 6th-brief `"Limit of 5 reached, delete one to add another"`, renamed, deleted with confirm, and verified refresh persistence. |
| 14 | Undo / Redo & Word / PDF export | `lib/history.test.ts` + `lib/export.test.ts` | **Pass** | Verified 50-entry cap, 500ms grouping, scoped `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z`, and non-empty `.docx`/`.pdf` `Blob` generation. |
