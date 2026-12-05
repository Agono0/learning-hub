# Core test contracts: arena consistency, BKT, archive containment, agenda, analytics

Grounded in `packages/core/tests/{arena-insights-consistency,arena-card-timeline,bkt,archive-containment,agenda,analytics}.test.ts` (read this session).

### DISC-567 Arena insights cross-module consistency contract

- **What it does:** tests/arena-insights-consistency.test.ts (75 lines) pins that the nemesis ranking, per-card timeline, practice rank, and run share text all read the same accepted grade logs and must never disagree about the same history.
- **Repo placement:** `packages/core/tests/arena-insights-consistency.test.ts` over `src/arena.ts`.
- **Rules:**
  - `analyzeCardPerformance`, `buildCardTimeline`, and `rankNemeses` consume identical input logs; the suite feeds deterministic pseudo-random logs and asserts the outputs agree.
  - A card that is a nemesis must look weak in its timeline; a rank must match the runs that produced it.
  - Only accepted grade logs count; the consistency property is defined over the accepted set.
  - New arena read surfaces join this suite: every consumer of the logs must stay consistent.
- **Acceptance:**
  - [ ] Nemesis, timeline, rank, and share outputs agree on the same logs.
  - [ ] Unaccepted logs move none of them.
- **Baseline:** [x] Implemented: `packages/core/tests/arena-insights-consistency.test.ts` shipped.
- **Dependencies:** DISC-562, DISC-563, DISC-564.
- **Notes:** Cross-module consistency suites catch the "two screens, two truths" bug class directly.

### DISC-568 Arena card timeline core contract

- **What it does:** tests/arena-card-timeline.test.ts (74 lines) pins the core card-timeline builder over `NemesisGradeEntry` fixtures.
- **Repo placement:** `packages/core/tests/arena-card-timeline.test.ts` over `src/arena.ts`.
- **Rules:**
  - `buildCardTimeline` assembles a card's per-attempt timeline from grade entries (cardId, grade, confidence, timeMs).
  - Ordering and aggregation are deterministic; the same history builds the same timeline.
  - The timeline shape is what the web CardTimeline component (PLAT-1095) renders; core shape and component props stay aligned.
  - Confidence and timing ride each entry, so the timeline can show both accuracy and speed trends.
- **Acceptance:**
  - [ ] A pinned history builds the expected timeline.
  - [ ] Entries keep their confidence and timeMs.
- **Baseline:** [x] Implemented: `packages/core/tests/arena-card-timeline.test.ts` shipped.
- **Dependencies:** DISC-567, PLAT-1095.
- **Notes:** Timeline is the per-card story view; it answers "why is this card my nemesis" from data.

### DISC-569 BKT engine contract

- **What it does:** tests/bkt.test.ts (88 lines) pins the Bayesian Knowledge Tracing engine (4-parameter HMM), starting with the sanity of `DEFAULT_BKT`.
- **Repo placement:** `packages/core/tests/bkt.test.ts` over `src/bkt.ts`.
- **Rules:**
  - `DEFAULT_BKT` provides valid probabilistic defaults: pInit, pTransit, and the slip/guess parameters all sit strictly in (0, 1).
  - Posterior updates stay in bounds for any observation sequence; probabilities never escape [0, 1].
  - Updates are monotonic in the expected direction: evidence of learning raises mastery, evidence against lowers it.
  - The engine is pure; the same history yields the same posterior.
- **Acceptance:**
  - [ ] Default parameters are all in range.
  - [ ] A long correct streak raises the posterior.
  - [ ] No sequence produces an out-of-range probability.
- **Baseline:** [x] Implemented: `packages/core/tests/bkt.test.ts` shipped.
- **Dependencies:** DISC-330 (scheduling sibling).
- **Notes:** BKT feeds mastery surfaces; parameter sanity tests are cheap insurance against a tuning typo.

### DISC-570 Archive containment contract

- **What it does:** tests/archive-containment.test.ts (322 lines) pins the bounded zip reader: `openBoundedZip` and the limits that keep hostile archives from exhausting memory or disk.
- **Repo placement:** `packages/core/tests/archive-containment.test.ts` over `src/archive-limits.ts`.
- **Rules:**
  - `ArchiveLimitError` is the typed breach error; every limit breach refuses with it, never a partial extract.
  - `MAX_DEFLATE_RATIO` caps the compression ratio (the zip-bomb guard); `INFLATE_PUSH_CHUNK` bounds inflate buffering.
  - `ArchiveLimits` is the configurable limit set; defaults are pinned.
  - The reader bounds total uncompressed size and entry counts, so a hostile archive cannot amplify.
- **Acceptance:**
  - [ ] An over-ratio archive raises ArchiveLimitError.
  - [ ] An over-size archive refuses before full inflation.
  - [ ] A valid archive within limits extracts.
- **Baseline:** [x] Implemented: `packages/core/tests/archive-containment.test.ts` shipped.
- **Dependencies:** DISC-556 (apkg budgets sibling), PLAT-1032.
- **Notes:** Every archive entry point (apkg, backups, channel payloads) goes through bounded reading; this suite owns the limits.

### DISC-571 Agenda builder contract

- **What it does:** tests/agenda.test.ts (74 lines) pins the agenda builder: the daily plan assembled from due counts, exams, in-progress lessons, focus minutes, and quests.
- **Repo placement:** `packages/core/tests/agenda.test.ts` over `src/agenda.ts`.
- **Rules:**
  - The agenda derives from the `AgendaInput` shape: dueCount, exams, inProgressLessons, focusMinutesToday against `FOCUS_TARGET_MINUTES`, and the active quest.
  - Prioritization is deterministic: the same inputs produce the same agenda ordering.
  - Empty inputs produce a sensible empty-day agenda, not an error.
  - Focus progress compares against the pinned target constant; the target lives in one place.
- **Acceptance:**
  - [ ] A pinned input set yields the expected agenda.
  - [ ] An empty day builds without error.
- **Baseline:** [x] Implemented: `packages/core/tests/agenda.test.ts` shipped.
- **Dependencies:** DISC-522, DISC-523.
- **Notes:** The agenda is the daily front door; deterministic priority is what makes "why is this first" answerable.

### DISC-572 Analytics engine contract

- **What it does:** tests/analytics.test.ts (299 lines) pins the analytics engine: calibration, focus leak, forecasts, heatmaps, and time-of-day performance.
- **Repo placement:** `packages/core/tests/analytics.test.ts` over `src/analytics.ts`.
- **Rules:**
  - `calibrationByCard` and `calibrationCurve` compare predicted versus actual outcomes; curves derive from review history.
  - `focusLeakTrend`, `forecastHistogram`, `heatmapData`, `hourOfDayAccuracy`, and `timeOfDayPerformance` each derive from recorded events, never stored aggregates.
  - `learningScore` composes its documented inputs; the composition is pinned.
  - All analytics are deterministic over the same history; timezone handling follows the offset-threading doctrine (PLAT-984).
- **Acceptance:**
  - [ ] Calibration curves match a manual recomputation.
  - [ ] The learning score matches its documented composition.
- **Baseline:** [x] Implemented: `packages/core/tests/analytics.test.ts` shipped.
- **Dependencies:** DISC-509 (derived-over-stored doctrine), PLAT-984.
- **Notes:** Analytics are claims about the user; deriving everything from raw history is what keeps the claims true.
