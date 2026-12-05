# 50.28 Arena handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/arena/**`. Folder `30-review-arena-run-integrity/` owns the planned ARN integrity spec (cross-owner, referenced only; its claims are the design, this file is the code). The arena's honest scope, stated in the route header: settlement is exactly-once and consistent in this local-first app, but grades remain client-controlled and honor-system; arena insights never feed the SRS scheduler. No inventory entries in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

### ARX-101 Building a run and settling it

- **Parent / sub-features:** ARX (arena handlers). Children: ARX-102..107.
- **What it does:** `GET /api/arena` builds an arena queue from real due cards and issues a server-owned run; `POST` settles a finished run.
- **Rules and edge cases:**
  1. The queue comes from the same `buildSession` engine as the review pipeline (weak-first priority, FSRS untouched): the arena is a presentation layer over review, and nothing here changes what is due or when.
  2. The GET ISSUES the run: an `arena_sessions` row binds the exact queue, guardian and boss flag to a fresh runId.
  3. Settlement integrity: the runId must reference a server-issued run owned by the caller's owner context (single-tenant `default`; UUID possession alone is not authorization, per the header).
  4. Every graded card must belong to the run's server-side queue snapshot, at most once: invented or repeated cards are a 400.
  5. Settlement claims atomically (open to settling, with a fencing token): concurrent duplicates serialize, exactly one commits, the rest observe 409 or settled; a crashed settler's stale claim can be reclaimed and the fencing token blocks the stale claimant from committing over the new owner.
  6. Reviews, bonus coins, arena XP, the run record, achievements and the status flip commit in ONE SQLite transaction via `executeBatchReview`'s afterReviews hook: a partial settlement is impossible.
  7. The outcome is RECOMPUTED server-side from the validated grade log with the server-owned guardian tuning: client score, combo, result and archetype fields are telemetry, never integrity inputs.
  8. Replays: an identical grade log on a settled run returns the stored response without re-minting; an altered log is 409.
- **Data:** writes arena sessions, reviews, coins, XP, run records, achievements.
- **API and events:** `GET` and `POST /api/arena`. Achievements evaluate inside the settlement transaction.
- **UI:** the arena page.
- **Repo placement:** `apps/web/src/server/handlers/arena/route.ts`; `claimArenaSettlement`, `completeArenaSettlementInTx`, `createArenaSession`, `recordArenaRun`, `executeBatchReview` in `packages/db`; `arenaSettlementSchema`, `buildSession`, `guardianForRun`, `summarizeGradeLog` in `packages/core`.
- **Dependencies:** RVQ (the review engine), ARX-102..107.
- **Acceptance:**
  - [ ] A card outside the queue snapshot is a 400.
  - [ ] Two simultaneous settlements of one run mint exactly once.
  - [ ] A replayed identical log re-mints nothing.
- **Test plan:** the folder 30 integrity suites exercise these paths; handler tests for the claim transitions.
- **Sources:** the route file (read, including the 40-line integrity header).
- **Baseline:** [x] works as described; the honor-system scope is the code's own statement.
- **Arabic and RTL:** no direction-specific behavior.

### ARX-102 The record book

- **Parent / sub-features:** ARX. Parent ARX-101.
- **What it does:** `GET /api/arena/history` returns aggregate stats, recent runs, per-deck records and the weekly trial.
- **Rules and edge cases:**
  1. Everything derives from the append-only `arena_runs` table: no mutable counters that could drift from history.
  2. A run counts toward every deck it touched; deck names enrich the per-deck record.
  3. The weekly trial computes the ISO week (Monday 00:00 UTC start, week-year fixed by the Thursday rule) and checks fixed templates (three wins, one boss win, a 12-combo) against the week's runs.
- **Data:** reads `arena_runs` and decks.
- **API and events:** `GET /api/arena/history`. No events.
- **UI:** the arena history page.
- **Repo placement:** `apps/web/src/server/handlers/arena/history/route.ts`; `getArenaStats`, `getArenaStatsByDeck`, `getArenaStatsByGuardian`, `listArenaRuns` in `packages/db`; `paceStats` in `packages/core`.
- **Dependencies:** ARX-103.
- **Acceptance:**
  - [ ] Stats equal a recompute over the raw rows.
- **Test plan:** handler test against seeded runs.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** deck names pass through unchanged, Arabic included.

### ARX-103 One run, round by round

- **Parent / sub-features:** ARX. Sibling ARX-102.
- **What it does:** `GET /api/arena/history/[id]` returns one run with its round-by-round grade log.
- **Rules and edge cases:**
  1. The log shown is the session's PERSISTED gradeLog: the normalized log settlement actually accepted, never client-supplied fields. Runs recorded before server-issued sessions existed may have no session, and then the log is simply empty.
  2. Card fronts resolve best-effort; cards deleted since the run render as a placeholder.
  3. The rival-pace series (cumulative score after each round) replays server-side with the run's own guardian tuning, stored modifier and the queue's real card formats: the same recompute settlement ran.
  4. A non-integer or negative id is 400; an unknown run is 404.
- **Data:** reads `arena_runs`, arena sessions and cards.
- **API and events:** `GET /api/arena/history/[id]`. No events.
- **UI:** the run detail view.
- **Repo placement:** `apps/web/src/server/handlers/arena/history/[id]/route.ts`; `getArenaRun`, `getArenaSession` in `packages/db`; `applyArenaModifier`, `applyGrade`, `guardianConfig`, `ARENA_DEFAULTS` in `packages/core`.
- **Dependencies:** ARX-102.
- **Acceptance:**
  - [ ] The score series matches what settlement computed.
- **Test plan:** handler test replaying a seeded run.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** card fronts render as stored, Arabic included.

### ARX-104 One card's arena history

- **Parent / sub-features:** ARX. Sibling ARX-102.
- **What it does:** `GET /api/arena/card/[id]` returns a card's attempt timeline across settled runs: grades, confidence, time per attempt, speed trend and streaks.
- **Rules and edge cases:**
  1. Built by the same core analysis as the nemesis ranking (ARX-105), over the last 200 settled grade logs.
  2. A card never seen in the arena is a 404 `card has no arena history`; a deleted card's front renders as `(card removed)`.
  3. Read-only practice insight; it never feeds the SRS scheduler.
- **Data:** reads settled grade logs and cards.
- **API and events:** `GET /api/arena/card/[id]`. No events.
- **UI:** the card detail's arena section.
- **Repo placement:** `apps/web/src/server/handlers/arena/card/[id]/route.ts`; `listSettledGradeLogs` in `packages/db`; `buildCardTimeline` in `packages/core`.
- **Dependencies:** ARX-105.
- **Acceptance:**
  - [ ] An unplayed card is 404, not an empty 200.
- **Test plan:** handler tests for the 404 and the placeholder.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** fronts truncate at 200 chars, Arabic included.

### ARX-105 Nemeses and redeemed cards

- **Parent / sub-features:** ARX. Sibling ARX-104.
- **What it does:** `GET /api/arena/nemesis` ranks the cards the arena keeps catching the learner on, plus redeemed cards and a mastery-tier breakdown.
- **Rules and edge cases:**
  1. Derived from the accepted grade logs of the last 100 settled runs through core `analyzeCardPerformance`; `limit` (default 5, max 20) sizes the nemesis and redeemed lists.
  2. Redeemed means hurt before, live streak now.
  3. Fronts resolve best-effort with the 140-char truncation; deleted cards get the placeholder.
  4. Practice insight only: honor-system grades, never feeding SRS or the economy (the header states this outright).
- **Data:** reads settled grade logs and cards.
- **API and events:** `GET /api/arena/nemesis?limit=`. No events.
- **UI:** the nemesis drill section.
- **Repo placement:** `apps/web/src/server/handlers/arena/nemesis/route.ts`; `analyzeCardPerformance`, `rankNemeses`, `redeemedCards`, `tierBreakdown` in `packages/core`.
- **Dependencies:** ARX-104.
- **Acceptance:**
  - [ ] A card with only good grades never appears as a nemesis.
- **Test plan:** handler test over seeded logs.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** fronts pass through unchanged, Arabic included.

### ARX-106 Practice rank and the activity heatmap

- **Parent / sub-features:** ARX. Parent ARX-101.
- **What it does:** `GET /api/arena/progress` returns the local practice rank, a per-day run-count heatmap, pace stats and personal bests.
- **Rules and edge cases:**
  1. `days` is 7 to 180, default 84; the rank derives from up to 5000 append-only run rows.
  2. The response carries `scope: 'local-practice'`: personal progression, never compared against anyone, and read-only (no coins, no SRS, no settlement involvement).
- **Data:** reads `arena_runs`.
- **API and events:** `GET /api/arena/progress?days=`. No events.
- **UI:** the arena progress section.
- **Repo placement:** `apps/web/src/server/handlers/arena/progress/route.ts`; `practiceRank`, `buildArenaActivityHeatmap`, `paceStats`, `personalBests` in `packages/core`.
- **Dependencies:** ARX-102.
- **Acceptance:**
  - [ ] The heatmap covers exactly `days` days ending today.
- **Test plan:** handler test for the window.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### ARX-107 Exporting the record book

- **Parent / sub-features:** ARX. Sibling ARX-102.
- **What it does:** `GET /api/arena/export` downloads every settled run, oldest first (capped at 2000), as CSV or JSON.
- **Rules and edge cases:**
  1. `format` is `csv` (default) or `json`; both land as attachments named `arena-record-<date>`.
  2. The JSON form is versioned and flagged `selfReported`: arena grades are client-controlled, so the file is a personal practice log, not a certificate.
  3. Read-only: nothing here touches coins, SRS or settlement.
- **Data:** reads `arena_runs`.
- **API and events:** `GET /api/arena/export?format=`. No events.
- **UI:** the arena history page.
- **Repo placement:** `apps/web/src/server/handlers/arena/export/route.ts`; `listArenaRunsForExport` in `packages/db`; `arenaRunsToCsv`, `buildArenaExport` in `packages/core`.
- **Dependencies:** ARX-102.
- **Acceptance:**
  - [ ] The JSON carries the selfReported flag.
- **Test plan:** handler tests for both formats.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** CSV is UTF-8; deck and card text pass through unchanged.
