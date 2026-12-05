# Database repositories: cognitive telemetry, trials, context, feedback, difficulty audit

**Status:** reachable - `packages/db/src/repos/cognitive-telemetry.ts` exists and the import graph reaches it; `packages/db/tests/delayed-feedback.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{cognitive-telemetry,cognitive-trials,context-variability,delayed-feedback,difficulty-audit}.ts` (headers and interfaces read this session).

### DISC-414 Cognitive load telemetry event store

- **What it does:** repos/cognitive-telemetry.ts records real-time cognitive-load telemetry events: per-response measurements that drive flow-zone detection and interventions.
- **Repo placement:** `packages/db/src/repos/cognitive-telemetry.ts`.
- **Rules:**
  - Each event row carries an optional `cardId`, `responseLatencyMs`, optional `hesitationVariance` and `editChurnCount`, the `estimatedCli` (cognitive load index), the `flowZone` classification, and any `interventionApplied`.
  - The store is an append-only event log: telemetry rows are inserted and read, never updated; a correction is a new event, not an edit.
  - `estimatedCli` and `flowZone` are recorded as computed by the engine at capture time; the repo never re-derives them on read, so history reflects what the user actually experienced.
  - `interventionApplied` records what the app did (or its absence), making intervention audit possible per event.
  - Reads apply `rowLimit` and order newest first; dashboards page through the log rather than loading it whole.
  - Events may exist without a card (open-ended study), so `cardId` stays nullable.
- **Acceptance:**
  - [ ] Recording an event persists all supplied measurements verbatim.
  - [ ] No update path exists for a telemetry row (code audit).
  - [ ] A telemetry read on a large log respects the configured row limit.
- **Baseline:** [x] Implemented: `packages/db/src/repos/cognitive-telemetry.ts` shipped.
- **Dependencies:** DISC-369.
- **Notes:** Telemetry is measurement, not grading; these rows never feed FSRS or XP.

### DISC-415 Cognitive trials shared read repository

- **What it does:** repos/cognitive-trials.ts turns raw revlog history into the trial shapes the metacognition engines (calibration profile, hypercorrection crucible) consume, as one shared definition that ended a real cross-host drift.
- **Repo placement:** `packages/db/src/repos/cognitive-trials.ts`.
- **Rules:**
  - Every query excludes rows present in `revlog_undos`: an undone review never counts as a miss or a success, on any host. This is load-bearing: before consolidation, only the web handlers excluded undos and the other hosts counted erased reviews.
  - Trial mapping is core's: `correctionTrialsFromRows` and `judgmentOfLearningFromRevlogRows` convert rows to trials; the repos gather facts, the engines own the math.
  - Queries join the cards table for FSRS state so trials carry scheduling context without a second round trip.
  - Confidence values map to forecasts through core's `confidenceToForecast`; no repo-local lookup table.
  - Candidate shapes (`CorrectionTrial`, `RelearnCandidate`, `RevlogTrialRow`) come from core; hosts never redeclare them.
  - Reads apply `rowLimit`; trial extraction over huge histories is bounded.
- **Acceptance:**
  - [ ] A review undone after a miss no longer appears in either engine's trials.
  - [ ] Web, headless server, and MCP return identical trial sets for the same database.
  - [ ] No mapping logic for trials exists in this repo's source (code audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/cognitive-trials.ts` shipped.
- **Dependencies:** DISC-398 (the same undo clause, per ADR 0004), DISC-379.
- **Notes:** The header documents the drift incident; cite it when a host asks to re-implement these queries locally.

### DISC-416 Context variability repository

- **What it does:** repos/context-variability.ts records where and when study sessions happen plus performance goals, and runs the audit that joins them to the review log; it never writes cards, schedules, or reviews.
- **Repo placement:** `packages/db/src/repos/context-variability.ts`.
- **Rules:**
  - Session rows capture place and time context; place values normalize through core's `normalizePlace` so "Home", "home ", and "HOME" aggregate together.
  - Noise levels come from core's `NOISE_LEVELS` and defaults from `CTX_DEFAULTS`; the repo stores core-validated values only.
  - The audit (`runContextAudit`, `summarizeContext`) is core logic run over repo-gathered facts (`CtxSession`, `CtxReview` shapes); reports come back as core's `CtxReport`.
  - Review facts respect `revlogUndos`: undone reviews are excluded from the audit's performance joins.
  - Invalid input (bad place, hours, times) is rejected at the repo boundary; the web handler answers 400, and no partial row is written.
  - The audit is read-only against cards, schedules, and reviews; only context sessions and goals are writable here.
- **Acceptance:**
  - [ ] Two sessions logged with differently cased place names aggregate under one place.
  - [ ] An undone review never moves the audit's per-context accuracy.
  - [ ] A bad hours value fails with no row written.
  - [ ] The same database yields the same `CtxReport` on web and MCP.
- **Baseline:** [x] Implemented: `packages/db/src/repos/context-variability.ts` shipped.
- **Dependencies:** DISC-369, DISC-398 (undo semantics).
- **Notes:** Goals in `contextGoals` are targets for variety, not commitments (DISC-411); they carry no stakes.

### DISC-417 Delayed-feedback corrections contract

- **What it does:** repos/delayed-feedback.ts owns the query behind delayed feedback (Butler and Roediger 2008): when a deck runs blind grading, the misses of the last 24 hours are restudied, front and back, before any new card in the next session.
- **Repo placement:** `packages/db/src/repos/delayed-feedback.ts`.
- **Rules:**
  - The corrections window is exactly `CORRECTIONS_WINDOW_MS` (86,400,000 ms, 24 hours): blind grades older than that are stale because the learner either restudied them already or FSRS has rescheduled the card anyway.
  - Only blind-graded misses qualify: the most recent active review must be grade 1 (Again) or 2 (Hard); Good and Easy grades never produce a correction.
  - Corrections restudy the whole card, front and back (the row carries `CardFormat` and full `CardContent`), not a hint or a cloze-only view.
  - Corrections are presented before the session's new cards; the ordering rule is part of the contract, not a UI preference.
  - This module owns the query: handlers and pages never inline it, so the window and grade rules have one definition.
  - Undone blind grades do not produce corrections; the window query respects the undo table.
- **Acceptance:**
  - [ ] A blind Again from 2 hours ago appears as a correction; the same grade from 25 hours ago does not.
  - [ ] A blind Good grade produces no correction.
  - [ ] Correction rows carry full front and back content.
  - [ ] The query exists only in this module (code audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/delayed-feedback.ts` shipped.
- **Dependencies:** DISC-376 (the grades it reads), DISC-398 (undo semantics).
- **Notes:** The 24-hour constant is a study-design parameter from the cited research; tune it only with an accompanying note.

### DISC-418 Difficulty audit measured-behavior derivation

- **What it does:** repos/difficulty-audit.ts derives the measured-behavior stream the difficulty audit shows, shared identically by the web handler, headless server, MCP tool, and CLI.
- **Repo placement:** `packages/db/src/repos/difficulty-audit.ts`.
- **Rules:**
  - The default audit window is `AUDIT_WINDOW_DAYS` (7 days); callers may widen it explicitly, and the window is always a parameter, never hardcoded per host.
  - The derivation computes exactly: total retrieval minutes (sum of revlog `timeMs` in the window), per-day retrieval minutes (today at index 0), deck-interleaving telemetry (consecutive same-deck pairs in review order), and distinct (day, deck) session pairs.
  - All reads filter through `revlog_undos`: append-only tables stay append-only, and undone reviews never count (Hard Rule #8).
  - Day boundaries use core's `dayKey` with an explicit `tzOffset` parameter, so audits are reproducible across machines and testable with fixed offsets.
  - The output is core's `MeasuredBehavior` type; hosts render it, they do not re-derive it.
  - The module is a pure read path over revlog plus cards; it writes nothing.
- **Acceptance:**
  - [ ] The four metric groups all come from one `deriveMeasuredBehavior` call (no per-host queries).
  - [ ] An undone review's time never appears in retrieval minutes.
  - [ ] Two runs with the same `tzOffset` and clock produce identical streams.
  - [ ] The repo performs zero writes (transaction audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/difficulty-audit.ts` shipped.
- **Dependencies:** DISC-398, DISC-379, DISC-369.
- **Notes:** AGENTS.md's reusable-query rule is why this lives in a repo; the header cites it directly.
