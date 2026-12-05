# Database repositories: ideas, goals, reading, study sessions, stats

**Status:** reachable - `packages/db/src/repos/goals.ts` exists and the import graph reaches it; `packages/db/tests/natural-key-goals-commitments.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{ideas,goals,reading,study-session,stats}.ts` (headers and interfaces read this session).

### DISC-394 Ideas incubator repository

- **What it does:** repos/ideas.ts implements the Zettelkasten idea incubator: staged ideation from seed through growing and validated to project, typed idea links, and hybrid offspring synthesis, with scoring and promotion logic held in core.
- **Repo placement:** `packages/db/src/repos/ideas.ts`.
- **Rules:**
  - The stage ladder is fixed: seed, growing, validated, project; stages come from core's `IdeaStage` type and promotion to a project goes through core's `promoteToProject`, never a direct status flip.
  - Incubator scoring (`incubatorScore`) is core-computed; the repo persists inputs and reads scores, it does not re-derive them.
  - Ideas may be created with an initial `linkedTo` set and a `resurfaceEveryDays` cadence; links are typed rows in `idea_links` with core's `IdeaLinkType`, not free-text references.
  - Hybrid offspring synthesis creates a new idea row linked to both parents through the same typed link mechanism; there is no separate offspring table.
  - Deletes register a `pendingTombstone` so incubated ideas stay deleted across devices.
  - Idea-evolution XP flows through `awardXp` with the canonical source; list reads apply `rowLimit`.
- **Acceptance:**
  - [ ] Promoting a validated idea creates a project row through the core path and links it to the idea.
  - [ ] A hybrid idea shows both parents via typed links.
  - [ ] A deleted idea does not resurrect after a sync merge.
  - [ ] Stage values outside the core union are rejected at the input boundary.
- **Baseline:** [x] Implemented: `packages/db/src/repos/ideas.ts` shipped.
- **Dependencies:** DISC-380, DISC-358, DISC-387 (the shared Zettelkasten model).
- **Notes:** The incubator is the Luhmann slip-box applied to half-formed thoughts; keep the resurface cadence honest rather than notification-driven.

### DISC-395 Goals repository and WOOP structure

- **What it does:** repos/goals.ts stores WOOP goals (Oettingen 2014) with structured implementation intentions (Gollwitzer and Sheeran 2006), if-then distraction plans, and bindings between goals and motivating quotes.
- **Repo placement:** `packages/db/src/repos/goals.ts`.
- **Rules:**
  - The WOOP fields are first-class: `wish`, `outcome`, `obstacle`, and `ifThenPlan`; a goal may save partial (wish alone) but the UI presents the four-part structure.
  - Implementation intentions decompose into `ifCondition` and `thenAction` columns alongside the combined plan text, so plans are queryable by trigger, not just displayable.
  - If-then distraction plans live in their own `ifthen_plans` table, separate from the goal's primary plan; a goal can carry several contingency plans.
  - Goal-quote bindings go through `goals_quotes`; a quote can back many goals and vice versa, with no denormalized quote text on the goal row.
  - `progressPct` is caller-set; the repo never auto-computes progress from unrelated activity, so a percentage always means what the user entered.
  - Deletes register `pendingTombstone` rows for goals and their plans.
- **Acceptance:**
  - [ ] A goal saved with only a wish round-trips with null outcome, obstacle, and plan.
  - [ ] Filtering plans by `ifCondition` returns matches from `ifthen_plans`.
  - [ ] Binding one quote to two goals creates two link rows and no quote copies.
  - [ ] A deleted goal and its plans stay deleted after sync.
- **Baseline:** [x] Implemented: `packages/db/src/repos/goals.ts` shipped.
- **Dependencies:** DISC-381 (the quotes being bound), DISC-358, DISC-369.
- **Notes:** The d = 0.65 effect-size citation for implementation intentions is in the header; it is why plans are structured fields rather than a notes blob.

### DISC-396 Reading repository: incremental reading, highlights, SQ3R

- **What it does:** repos/reading.ts covers three reading workflows in one module: incremental reading queues (Wozniak 1999), Readwise-style highlight resurfacing with spaced triage, and SQ3R active-reading sessions (Robinson 1946).
- **Repo placement:** `packages/db/src/repos/reading.ts`.
- **Rules:**
  - All scheduling logic lives in core: `nextFragment` picks the next incremental-reading fragment, `resurfaceHighlights` and `resurfaceSeen` drive highlight resurfacing, and `triageUpdate` applies a triage decision; the repo persists and fetches only.
  - Highlight triage states come from core's `HighlightTriage`; a triaged highlight linked to a card via `highlights.card_id` is what makes its source count as tested (DISC-390).
  - SQ3R sessions persist as `sq3r_sessions` rows with structured `Sq3rQuestionItem` questions; survey headings come from core's `extractSurveyHeadings`, never re-parsed per host.
  - Sources carry a `kind` from core's `SourceKind` and an optional URL; content is stored on the source row, so incremental reading works offline.
  - Deletes across sources, highlights, and sessions register `pendingTombstone` rows.
  - Every multi-row write runs in one `withTransaction`; list reads apply `rowLimit`.
- **Acceptance:**
  - [ ] Two hosts resurfacing highlights on the same day return the same set (same core function, same data).
  - [ ] A triage decision updates exactly the highlight row and any linked card reference atomically.
  - [ ] An SQ3R session's questions round-trip as structured items, not flattened text.
  - [ ] A deleted source takes its highlights with it and syncs the deletion.
- **Baseline:** [x] Implemented: `packages/db/src/repos/reading.ts` shipped.
- **Dependencies:** DISC-390 (coverage panel reading the same links), DISC-358, DISC-374.
- **Notes:** The three workflows share one module because they share the sources and highlights tables; split only if the schema splits.

### DISC-397 Study session selector pipeline

- **What it does:** repos/study-session.ts is the one read-only pipeline behind the study-session feature on API, CLI, and MCP: it scans card columns in scope, runs core's pure selector, then fetches labels for just the picked cards.
- **Repo placement:** `packages/db/src/repos/study-session.ts`.
- **Rules:**
  - The pipeline never writes a card, a schedule, or a review; selection is a read-only projection.
  - The scan reads card columns, never card content; labels for the picked cards only come from `cardLabel` afterward, so large decks do not pay content-read costs for unpicked cards.
  - Selection runs core's `selectStudySession` with `decayFromWeights` and a `parseStudySessionFilter` parsed filter; hosts pass filter text through the same parser, so CLI and web filters mean the same thing.
  - Reads are bounded by honesty, not sampling: when more than `STUDY_SESSION_LIMITS.maxScan` cards are in scope, the request is refused with an instruction to narrow by deck, because sampling would make both "no card matched" and "these are the weakest cards" untrue.
  - Returned cards carry `dueInDays` computed from the same `now` the selector used; mixing clocks between selection and display is a bug.
- **Acceptance:**
  - [ ] A scope over the max-scan limit returns a refusal naming the limit, never a sampled subset.
  - [ ] Web and CLI produce identical selections for the same filter and database.
  - [ ] The pipeline performs zero writes (transaction audit).
  - [ ] Labels are fetched only for selected cards (query count does not scale with unpicked cards).
- **Baseline:** [x] Implemented: `packages/db/src/repos/study-session.ts` shipped.
- **Dependencies:** DISC-369, DISC-379 (the FSRS state the selector reads).
- **Notes:** The refusal-instead-of-sampling rule is the module's central honesty contract; any "just sample it" change needs an ADR.

### DISC-398 Learning statistics single-definition repository

- **What it does:** repos/stats.ts is the single address for the due-count, today-tallies, retention, forecast, and deck-listing aggregations every host shows, replacing per-host re-implementations that had already diverged (tech-debt record TD-01).
- **Repo placement:** `packages/db/src/repos/stats.ts`.
- **Rules:**
  - One definition, every host: web handlers, the headless server, MCP tools, and CLI commands all call this module; re-implementing any of these aggregations per host is a review blocker (TD-01 documents the divergence this ended).
  - The `NOT EXISTS revlog_undos` exclusion inside the tallies is the undo semantics (ADR 0004): undone reviews never count, and that clause must never be hand-written elsewhere again.
  - Due counts consider unsuspended cards due at the evaluated instant only; suspended cards are excluded in the query, not filtered afterward.
  - Forecasts come from core's `forecastNext30Days`; day boundaries come from core's `dayKey`, so a stat cannot drift from the review engine's calendar.
  - Every function accepts `StatsQueryOptions` with injectable `now` and `database`, so tests pin both the clock and the handle.
  - The module is read-only; no aggregation writes rollups back (rollup tables, where they exist, are owned by their own repos).
- **Acceptance:**
  - [ ] Undoing today's only review drops the today tally to zero on the next read.
  - [ ] All four hosts return byte-identical due counts for the same instant.
  - [ ] A suspended due card never appears in the due count.
  - [ ] A fixed `now` injection makes every query deterministic under test.
- **Baseline:** [x] Implemented: `packages/db/src/repos/stats.ts` shipped.
- **Dependencies:** DISC-379 (undo semantics source), DISC-369.
- **Notes:** Response shapes here are frozen by the TD-01 cleanup; shape changes need a host-by-host migration note.
