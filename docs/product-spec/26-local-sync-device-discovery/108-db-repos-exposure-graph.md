# Database repositories: elaboration, exposure, interference, knowledge graph, readiness

**Status:** reachable - `packages/db/src/repos/elaborative-interrogation.ts` exists and the import graph reaches it; `packages/db/tests/readiness-repo.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{elaborative-interrogation,exposure,interference,knowledge-graph,readiness}.ts` (headers and interfaces read this session).

### DISC-419 Elaborative interrogation repository

- **What it does:** repos/elaborative-interrogation.ts persists the fact bank, per-fact adaptive state, and an append-only attempt log for the elaborative-interrogation engine, with all grading and scheduling pure in core.
- **Repo placement:** `packages/db/src/repos/elaborative-interrogation.ts`; engine in `@learning-hub/core/elaborative-interrogation`.
- **Rules:**
  - Facts validate against core's `eiFactSchema` before storage; the bank holds only well-formed `EiFact` rows.
  - Adaptive state transitions come from core: `initialState`, `updateState`, `nextStyle`, and `buildQueue` own scheduling and prompt-style selection; the repo stores `EiFactState` as computed.
  - The attempt log is append-only: every graded explanation is a permanent row; summaries come from core's `summarize` over the log, never from mutated per-fact counters alone.
  - Grading maps through core's `gradeExplanation` and `gradeToFsrsRating`; no repo-local grade math.
  - Day numbers are integer days since the Unix epoch in UTC, matching the core engine exactly; local dates must not leak into stored day fields.
  - Queue items (`EiQueueItem`) are core-shaped; hosts render the queue, they do not re-sort it.
- **Acceptance:**
  - [ ] A fact failing the core schema never reaches the database.
  - [ ] Re-running the same attempts through core's summarize yields the stored summary.
  - [ ] Stored day fields are integers agreeing with UTC epoch days.
  - [ ] No update path exists for attempt rows (code audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/elaborative-interrogation.ts` shipped.
- **Dependencies:** DISC-376 (FSRS ratings the grades map into), DISC-374.
- **Notes:** The UTC-epoch day rule is what keeps scheduling consistent when the user changes timezones.

### DISC-420 Ambient exposure ledger

- **What it does:** repos/exposure.ts records incidental encounters of vocabulary and technical terms across reading, notes, and lessons, and computes promotion eligibility at read time so the promotion rule stays single-sourced in core.
- **Repo placement:** `packages/db/src/repos/exposure.ts`.
- **Rules:**
  - `exposure_events` is append-only: every row is one encounter; rollups (counts, distinct days) are computed at read time, never stored.
  - The promotion rule (the Waring and Nation spaced-encounter threshold) lives in core's `meetsPromotionThreshold`; the repo surfaces `eligibleForPromotion` by calling it, never by re-implementing the threshold.
  - Tokens normalize through core's `normalizeExposureToken`; summaries group by the normalized form while keeping a sample surface token for display.
  - Source types are the closed set reading, note, lesson; an encounter from anywhere else is rejected.
  - Summaries carry firstSeen, lastSeen, encounterCount, and distinctDays together; distinct days, not raw count, is what the spaced-encounter rule consumes.
  - Promotion to a card is a separate explicit action against the cards table; the ledger itself never creates cards.
  - Reads apply `rowLimit`.
- **Acceptance:**
  - [ ] Two encounters on one day count once toward distinctDays.
  - [ ] A token with different casing or whitespace aggregates under one normalized form.
  - [ ] Eligibility flips exactly when core's threshold function says so (property test against the core function).
  - [ ] No stored counter columns exist on the ledger (schema audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/exposure.ts` shipped.
- **Dependencies:** DISC-369, DISC-382 (surfaces that surface promotions).
- **Notes:** Read-time rollups are the integrity mechanism: there is no counter that could drift from the event log.

### DISC-421 Interference and confusability repository

- **What it does:** repos/interference.ts feeds the interference audit: it reads cards and recent reviews, runs the pure audit in core, and stores the learner's pair decisions and drill tallies.
- **Repo placement:** `packages/db/src/repos/interference.ts`.
- **Rules:**
  - The audit is core's `runInterferenceAudit` and `summarizeInterference` over repo-gathered `InfCard` and `InfReview` facts; defaults come from `INF_DEFAULTS`.
  - Review facts respect `revlogUndos`: an undone review never feeds the confusability signal.
  - Card cue/target shaping uses core's `cardCueTarget`; pairs are canonicalized with core's `orderedPair` so the pair (A, B) and (B, A) are one row.
  - Learner decisions on pairs (`PairDecision`) persist in `interference_pairs`; drills build through core's `buildDrill` and `spreadPairs`, with tallies stored in `interference_drills`.
  - Cards, schedules, and reviews are never written here: the repo's writes are limited to pair decisions and drill tallies.
  - All multi-row writes run in one transaction (the `Db` union accepts a caller's transaction).
- **Acceptance:**
  - [ ] Marking a decision on pair (A, B) updates the same row as (B, A).
  - [ ] An undone review never changes the audit output.
  - [ ] A drill's spread order matches core's `spreadPairs` for the same input.
  - [ ] The repo contains no writes to cards, revlog, or schedule tables (code audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/interference.ts` shipped.
- **Dependencies:** DISC-398 (undo semantics), DISC-374.
- **Notes:** Pair canonicalization is what keeps the learner's decision stable regardless of which card surfaced first.

### DISC-422 Knowledge graph and Anki mapping repository

- **What it does:** repos/knowledge-graph.ts persists Milestone 13's curriculum concept dependency graph (with cycle prevention) and the Anki note/card synchronization mappings.
- **Repo placement:** `packages/db/src/repos/knowledge-graph.ts`.
- **Rules:**
  - Adding a dependency edge runs core's `willCreateCycle` first; a cyclic edge (including the self-loop A to A) throws `ConceptCycleError` and nothing is written.
  - The graph is acyclic by enforcement, not convention: every write path goes through the cycle check, so no backdoor insert can create a loop.
  - Anki sync mappings persist per note/card with the sync mode from core's `AnkiSyncMode`; mappings are the reconciliation record between local cards and an Anki collection, not a copy of the cards.
  - Deletes across dependencies, ideas, and note links register `pendingTombstone` rows.
  - Graph and mapping writes run inside `withTransaction`; list reads apply `rowLimit`.
  - The repo links into the ideas and notes link tables for graph reads but never writes those tables here.
- **Acceptance:**
  - [ ] Adding an edge that closes a cycle fails with `ConceptCycleError` and the graph is unchanged.
  - [ ] A self-referential edge is rejected by the same error.
  - [ ] An Anki mapping round-trips its sync mode exactly.
  - [ ] A deleted dependency stays deleted after a sync merge.
- **Baseline:** [x] Implemented: `packages/db/src/repos/knowledge-graph.ts` shipped.
- **Dependencies:** DISC-358, DISC-374; DISC-408 (the curriculum graph driving locking).
- **Notes:** `ConceptCycleError` names both endpoints in its message so hosts can show the offending pair.

### DISC-423 Exam readiness projection repository

- **What it does:** repos/readiness.ts supplies the read-only projections the exam-readiness forecast needs; the forecast itself is pure and lives in core.
- **Repo placement:** `packages/db/src/repos/readiness.ts`.
- **Rules:**
  - The module writes nothing: it is a projection layer over cards, decks, examDates, and skills.
  - The forecast is core's `buildReadinessReport`, with `planBudget`, `rankReviewGains`, and `reviewsNeededFor` for the planning numbers; the repo only loads rows.
  - Card reads select exactly the columns core's `ReadinessCard` shape needs (id, deckId, skillId, state, stability, difficulty, and peers): the projection never SELECTs card content, keeping the read cheap and the privacy surface small.
  - Exam dates parse through core's `parseExamDate`, shared with exam prep (DISC-409).
  - Review-gain ranking comes from core's `rankReviewGains` so "what to review next" is identical on every host.
  - A missing exam or an empty deck yields an empty-but-valid report, not an error; only malformed input errors.
- **Acceptance:**
  - [ ] The card projection's selected columns match core's `ReadinessCard` field set exactly.
  - [ ] All hosts produce the same `ReadinessReport` for the same database and exam.
  - [ ] No content columns appear in the repo's queries (code audit).
  - [ ] The repo performs zero writes (transaction audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/readiness.ts` shipped.
- **Dependencies:** DISC-409, DISC-397, DISC-379.
- **Notes:** The narrow-column rule doubles as privacy hygiene for the MCP host, where projections cross a tool boundary.
