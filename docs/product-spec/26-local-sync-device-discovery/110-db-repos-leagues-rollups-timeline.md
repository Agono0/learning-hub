# Database repositories: leagues, remote links, task rollups and the activity timeline

Grounded in `packages/db/src/repos/{leagues,league-remote,league-remote-sync,tasks-rollups,timeline}.ts` (headers and interfaces read this session).

### DISC-429 Competitive leagues repository

- **What it does:** repos/leagues.ts (about 2,100 lines) persists competitive study leagues: seasonal leagues with divisions, promotion and relegation rounds, head-to-head duels with Elo exchange, and seeded single-elimination tournaments.
- **Repo placement:** `packages/db/src/repos/leagues.ts`.
- **Rules:**
  - The pure rules live in core (`@learning-hub/core/leagues`): point awards, round closing, league and tournament creation, division order, duel decisions, standings, and Elo updates; the repo persists and reconstructs that state, never re-derives it.
  - Divisions follow core's `DIVISION_ORDER`; promotion and relegation are round outcomes computed by core, then stored.
  - Duels exchange Elo through core's `duelEloUpdate`, and a duel's completion is core's `isDuelComplete`; the repo records results, not ratings math.
  - Tournaments are seeded single-elimination brackets; seeding comes from core, bracket rows record outcomes.
  - Every function takes an optional trailing database handle so tests and transactions share a connection (the family-wide pattern).
  - The schema version is core's `LEAGUES_SCHEMA`; persisted state must reconstruct under that version.
- **Acceptance:**
  - [ ] A season's standings match core's `divisionStandings` over the stored rows.
  - [ ] A completed duel's Elo change equals core's update for those ratings.
  - [ ] Reconstructing league state from the database passes under `LEAGUES_SCHEMA`.
- **Baseline:** [x] Implemented: `packages/db/src/repos/leagues.ts` shipped.
- **Dependencies:** DISC-374, DISC-392 (local duel/focus facts feeding points).
- **Notes:** The repo's size comes from reconstruction coverage, not from rules; keep rules in core.

### DISC-430 Remote league link bookkeeping

- **What it does:** repos/league-remote.ts is local bookkeeping for remote league authority links: which remote league this device talks to, and the next signing sequence number.
- **Repo placement:** `packages/db/src/repos/league-remote.ts`.
- **Rules:**
  - This is INACTIVE GROUNDWORK (consumed by the worker's LeagueRoom); nothing user-facing depends on it until remote leagues are enabled.
  - A link holds no keys and no scores: the authority owns standings, and the local database only remembers where it stopped signing.
  - The queue is core's `SyncQueue` (`createSyncQueue`, `enqueue`, `SyncQueueSchema`), validated against the core schema on read.
  - Mutations enqueue as core `LeagueMutation` values; the repo never invents mutation shapes.
  - Link and queue writes that must land together run in one `withTransaction`.
- **Acceptance:**
  - [ ] A stored link round-trips the remote identifier and next sequence number.
  - [ ] A corrupted queue payload fails core schema validation instead of loading.
  - [ ] The link table contains no key material and no score rows.
- **Baseline:** [x] Implemented: `packages/db/src/repos/league-remote.ts` shipped as groundwork.
- **Dependencies:** DISC-429; DISC-374.
- **Notes:** "No keys and no scores" is the security boundary: compromise of the local database cannot forge standings.

### DISC-431 Remote league sync pusher

- **What it does:** repos/league-remote-sync.ts is the single place that pushes a linked remote league's queue and reads its state, shared by the web route and the CLI so both sign, flush, and record outcomes identically.
- **Repo placement:** `packages/db/src/repos/league-remote-sync.ts`.
- **Rules:**
  - INACTIVE GROUNDWORK: nothing calls this unless the owner enables remote leagues.
  - The caller supplies `fetch`: the web server routes it through its guarded fetch (PLAT-938), and tests wire it straight into a room; the module itself never picks a transport.
  - Signing uses core's `leagueSignerFromStoredKey`; sequence tracking uses core's `createSeqTracker`, with local `bumpSeqAtLeast` keeping the stored sequence monotonic.
  - Flush, prune, and summarize are core functions (`flushQueue`, `pruneQueue`, `summarizeQueue`); the repo applies their outcomes to stored rows.
  - The online identity comes from the existing online repo (DISC-392 family); no second identity is minted here.
  - One implementation for web and CLI is the point: divergent signing behavior between hosts is a defect.
- **Acceptance:**
  - [ ] A flush through the web route and the CLI produces identical recorded outcomes for the same queue.
  - [ ] A failed transport leaves the queue intact and the stored sequence unchanged.
  - [ ] With remote leagues disabled, no code path reaches this module.
- **Baseline:** [x] Implemented: `packages/db/src/repos/league-remote-sync.ts` shipped as groundwork.
- **Dependencies:** DISC-430, PLAT-938, DISC-392.
- **Notes:** Caller-supplied fetch is what lets tests run a whole flush in-process without network.

### DISC-432 Task worklog rollups

- **What it does:** repos/tasks-rollups.ts is the read-side rollup layer over time logs, shared by the CLI and MCP; the web handlers compute the same shapes inline.
- **Repo placement:** `packages/db/src/repos/tasks-rollups.ts`.
- **Rules:**
  - `worklogRollup(from, to)` returns per-day and per-task tracked time between two YYYY-MM-DD days, inclusive, plus total milliseconds and the log count.
  - Aggregation is a fold over `listTimeLogs` rows: per-day totals keyed by the log's day, per-task totals keyed by task id, with the task title resolved via `getTaskItem`.
  - A task with no title still rolls up; its title field reads null rather than blocking the rollup.
  - The archive pass (`runArchivePass`) is the only mutating helper re-exported here; rollups themselves never write.
  - The web handlers must produce the same shapes; if a shape changes here, the inline web computation changes with it.
- **Acceptance:**
  - [ ] A rollup over three days matches a hand-summed fold of the same logs.
  - [ ] The CLI and the web worklog endpoint agree on totals for the same range.
  - [ ] Logs on the boundary days (from and to) are included.
- **Baseline:** [x] Implemented: `packages/db/src/repos/tasks-rollups.ts` shipped.
- **Dependencies:** DISC-385 (tasks and time logs).
- **Notes:** Inclusive boundaries are the documented contract; a consumer wanting exclusive ends must shift the range itself.

### DISC-433 Activity timeline contract

- **What it does:** repos/timeline.ts merges one read-only activity stream over the append-only ledgers (xp_events, revlog, friction_events, forest_plots, study_coin_ledger) plus focus sessions.
- **Repo placement:** `packages/db/src/repos/timeline.ts`.
- **Rules:**
  - The timeline writes nothing: it is a query over facts that already exist, which keeps it honest and free of its own consistency problems.
  - Entry kinds come from a closed set: review, xp, focus, tree, coin, friction, achievement, goal, habit.
  - Each entry carries the ISO timestamp of the underlying fact, a title, and an optional detail; there is no synthesized event without a source row.
  - Machine codes humanize for display by replacing every underscore run with a space ("snake_case_id" reads "snake case id"); display copy never shows raw codes.
  - Sources stay append-only: the timeline reading them must never trigger a write into any ledger.
- **Acceptance:**
  - [ ] Every timeline entry traces to a real row in one of the listed sources.
  - [ ] The merged stream orders by the underlying fact timestamp.
  - [ ] No raw snake_case code reaches rendered UI copy.
- **Baseline:** [x] Implemented: `packages/db/src/repos/timeline.ts` shipped.
- **Dependencies:** DISC-379, DISC-360, DISC-393, DISC-399 (the ledgers it merges).
- **Notes:** Because the timeline is free of writes, it is the safest surface to extend: add a source by adding a query arm, never a table.
