# 55.7 The difficulty audit page

Header: repo checked at commit ada9df660bd5523b1b1ab20bf23e788acc38651b of `main` (the spec branch tip is 192ce38cd3b77dec2de552a7c3e86206d047998e). Template: `../00-entry-template.md`. Grounded in `apps/web/app/difficulty/page.tsx` (135 lines, read in full) and `apps/web/src/server/handlers/cognitive/difficulty-audit/route.ts` (read at lines 1 to 60), with `packages/db/src/repos/difficulty-audit.ts` for `AUDIT_WINDOW_DAYS`. PLAT-1376 owns the `DifficultyAuditStudio` component contract; DISC-806 owns the server-side audit. This file records the page around them.

Everything here comes from reading the code, not from a run. Statements that only a run can settle carry `[unverified]`.

### DAUD-101 The measured stream, its timezone offset and the two failure states

- **Parent / sub-features:** area 55 as-built web pages. Children DAUD-102 (the self-report submit and the evidence section).
- **What it does:** `/difficulty` opens on what the system can measure from the review log, and states plainly that the technique mix is not measurable and has to be self-reported.
- **Rules and edge cases:**
  1. The measured payload is one query under the key `['cognitive-difficulty-audit']`: `GET /api/cognitive/difficulty-audit?tzOffset=<new Date().getTimezoneOffset()>`.
  2. The route derives the measured stream from revlog for `AUDIT_WINDOW_DAYS`, which is 7, and returns `{ ok, measured, spacing, interleaving, techniqueMix, windowDays }`.
  3. `techniqueMix.measurable` is always false and the route says so in a note and returns `SELF_REPORT_PROMPTS` instead of minutes, so the page can never present an inferred technique mix as measured.
  4. The page ignores the returned `windowDays` and never displays the window, so the learner cannot see that the audit covers the last 7 days.
  5. `tzOffset` is the browser's `getTimezoneOffset()` in minutes, which is positive west of UTC and negative east of it (Cairo reports -120). The route accepts -720 to 840. Whether `deriveMeasuredBehavior` expects the same sign as `getTimezoneOffset` is `[unverified]`; a sign mismatch would shift the day buckets by the offset twice.
  6. A failed query renders a danger `Callout` titled "Could not load telemetry" with the body "The measured audit failed to load. Review some cards and reload , the audit needs review-log telemetry for spacing and interleaving." There is no retry control; the learner has to reload the page.
  7. While the query is pending, or before it has data, the page renders a `Panel` titled "Reading your review log…" with three `Skeleton` bars inside an `aria-hidden` wrapper.
  8. With data the page mounts `DifficultyAuditStudio` with `measured`, `spacingVerdict`, `spacingGuidance`, `interleavingVerdict`, `interleavingGuidance` and the submit callback; the verdict and guidance strings are rendered by the studio, not the page.
  9. The page is a client component and the query has no `enabled` guard, so it runs on mount with no other precondition.
- **Data:** `MeasuredAuditPayload { ok, measured: MeasuredPayload, spacing: { verdict, guidance, totalMinutes }, interleaving: { verdict, guidance, totalReviews }, techniqueMix: { measurable: false, note, prompts[] }, windowDays }`.
- **API and events:** `GET /api/cognitive/difficulty-audit`. No events.
- **UI:** `PageHeader`, the danger `Callout`, the loading `Panel` with skeletons, and the studio.
- **Repo placement:** `apps/web/app/difficulty/page.tsx` (`DifficultyPage`, the query and the three branches); `apps/web/src/server/handlers/cognitive/difficulty-audit/route.ts` (`GET`); `packages/db/src/repos/difficulty-audit.ts` (`AUDIT_WINDOW_DAYS = 7`).
- **Dependencies:** PLAT-1376, DISC-806, `deriveMeasuredBehavior`, `auditSpacing`, `auditInterleaving`.
- **Acceptance:**
  - [ ] The technique mix is never presented as measured.
  - [ ] A failed telemetry read shows the danger callout and no studio.
  - [ ] The loading panel appears only while the query is pending.
  - [ ] The audit window is visible to the learner. (Not implemented.)
- **Test plan:** component test with a mocked transport for the success, loading and failure branches; a handler test that `techniqueMix.measurable` is false and the prompts come from core.
- **Sources:** repo verified at ada9df66: `apps/web/app/difficulty/page.tsx` (lines 44 to 105), `apps/web/src/server/handlers/cognitive/difficulty-audit/route.ts` (lines 1 to 57), `packages/db/src/repos/difficulty-audit.ts` (line 15).
- **Baseline:** `[x]` implemented: the query, the honest technique-mix boundary and both failure branches ship. `[ ]` for a retry control and for showing the window.
- **Arabic and RTL:** the header subtitle and the callout copy are English literals; the verdict and guidance strings come from core in English; the panel and callout mirror through their own container.

### DAUD-102 The self-report submit and the evidence section

- **Parent / sub-features:** DAUD-101. Children: none.
- **What it does:** The studio hands back the learner's technique minutes, the page sends them for the integrated audit, and the page ends with the evidence table the audit scores against plus a line naming which inputs are measured and which are self-reported.
- **Rules and edge cases:**
  1. `submitReport(minutesByTechnique)` posts `{ windowDays: 7, minutesByTechnique, tzOffset }` to the same route and returns `res.ok ? res.report : null`, so a refused audit reaches the studio as `null` and the page shows no error of its own.
  2. The route validates the self-reported minutes against `selfReportedBehaviorSchema`, recomputes the measured stream server-side, and never trusts a client-supplied measured stream.
  3. The response is the integrated audit: dividend, fluency-illusion risk, the spacing and interleaving verdicts, the substitution plan and the composite. The page passes none of it to the studio; the studio receives only the callback and renders whatever it gets back. `[unverified]` for the studio's own rendering, which PLAT-1376 covers.
  4. The evidence section is a `<section aria-label="Evidence reference">` that rises in through `useGsapReveal`, so reduced-motion users get it statically.
  5. The evidence copy is three fixed paragraphs: high utility (practice testing, distributed practice), moderate utility (interleaving, self-explanation, elaborative interrogation) and low utility (rereading, highlighting, summarization, keyword mnemonics, imagery, with the fluency-illusion note attributed to Bjork and Bjork 2011).
  6. The source line names Dunlosky, Rawson, Marsh, Nathan and Wegner 2013 in Psychological Science in the Public Interest and points at `packages/core/src/difficulty-audit` for the mapping from rating to score.
  7. A closing banner states the boundary in one line: "Measured: retrieval minutes, session spacing, deck interleaving (review log). Self-reported: technique minutes (the studio log above)."
  8. The evidence table is static text and does not change with the audit, so it can drift from the scoring constants in core without any test failing. `[unverified]` as a defect claim, but the coupling is only by hand.
- **Data:** `minutesByTechnique: Record<string, number>`; `DifficultyAuditReport`.
- **API and events:** `POST /api/cognitive/difficulty-audit`.
- **UI:** the studio (PLAT-1376), the evidence section with its heading and three paragraphs, the source line and the measured-versus-self-reported banner.
- **Repo placement:** `apps/web/app/difficulty/page.tsx` (`submitReport`, the evidence section, the banner); `packages/core` `auditDesirableDifficulty`, `SELF_REPORT_PROMPTS`.
- **Dependencies:** DAUD-101, PLAT-1376, DISC-806.
- **Acceptance:**
  - [ ] The submit body carries the window, the minutes and the offset.
  - [ ] A refused audit does not throw and does not invent a report.
  - [ ] The measured and self-reported sources are named on screen.
  - [ ] The evidence table is checked against the scoring constants by a test. (Not implemented.)
- **Test plan:** component test with a mocked POST for an ok and a not-ok response; a core test asserting the utility ratings named on the page match the constants.
- **Sources:** repo verified at ada9df66: `apps/web/app/difficulty/page.tsx` (lines 62 to 74, 106 to 135), `apps/web/src/server/handlers/cognitive/difficulty-audit/route.ts` (`POST` header lines 54 to 60).
- **Baseline:** `[x]` implemented: the submit and the evidence section ship.
- **Arabic and RTL:** the evidence paragraphs and the banner are English literals; the studio's own strings are its contract's concern; nothing on this page is direction-specific.
