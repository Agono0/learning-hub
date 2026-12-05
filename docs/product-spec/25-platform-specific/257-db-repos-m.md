# Platform Spec Entries - DB Repositories M

Platform-specific entries for the platform-specific lane. Batch 150, file 2 of 3: packages/db repositories (social, stats, study-plan, study-session, sync-meta). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1695 Social repository contract

What it does: Serverless Social repository - solo boss battles derived from revlog, and decentralized Gist friend connections. Uses core boss helpers (`BOSS_ROSTER`, `calculateCombatTurn`) and core `computeLevel` from motivation.

Repo placement: `packages/db/src/repos/social.ts` (246 lines).

Rules:

- Boss battles derive from revlog facts; combat math via core `calculateCombatTurn` over the core `BOSS_ROSTER`.
- Friend connections are decentralized, Gist-based.
- Levels via core `computeLevel`.

Acceptance:

- [x] Solo boss battles derived from revlog with core combat helpers
- [x] Gist-based decentralized friend connections
- [x] Core `computeLevel` used

Baseline: Implemented. Serverless social repository shipped in packages/db.

Dependencies: boss core PLAT-1614; motivation core PLAT-1639-area; friends leaderboard DISC-871 (the `lh-stats/v1` surface).

Notes: "Serverless" means the social layer runs on Gist and local derivation, not on a hosted social backend.

### PLAT-1696 Learning stats repository contract

What it does: Learning-stats repository - the read-only "due / today / retention / forecast / decks" aggregations shared by every host (web handlers, headless server, MCP tools, CLI commands). One definition, every host: the header records that these queries were previously re-implemented per host (due-count 5 times, today-tallies 4, retention+forecast 4, deck listing 2 with already-diverged response shapes) before centralizing here.

Repo placement: `packages/db/src/repos/stats.ts` (226 lines).

Rules:

- Five aggregation families: due, today, retention, forecast, decks.
- Read-only.
- One definition shared by web handlers, headless server, MCP tools and CLI.

Acceptance:

- [x] Due/today/retention/forecast/decks aggregations shared across all hosts
- [x] Read-only
- [x] Divergence history recorded descriptively in the header

Baseline: Implemented. Learning stats repository shipped in packages/db.

Dependencies: dashboard surfaces (stats route DISC-818); revlog and cards schema.

Cross-references: Duplicate of PLAT-1329 (canonical) for the same subject.

Notes: The per-host re-implementation counts in the header are the repo's own record of why this centralized.

### PLAT-1697 Study plan repository contract

What it does: Study Plan repository - weekly study template, workload distribution, rest-day handling and exam timeline integration. Persists over `examDates` and `studyPlans` schema tables; planning itself is core `buildStudyPlan` with core `PlanCourse`/`WeeklyPlan` types.

Repo placement: `packages/db/src/repos/study-plan.ts` (112 lines).

Rules:

- Persists weekly templates, workload distribution, rest-day handling and exam timeline.
- Planning math is core `buildStudyPlan`; types from core.

Acceptance:

- [x] Weekly template, rest-day handling and exam timeline persist
- [x] Core `buildStudyPlan`/`PlanCourse`/`WeeklyPlan` used

Baseline: Implemented. Study plan repository shipped in packages/db.

Dependencies: study-plan core DISC-1151.

Cross-references: Duplicate of PLAT-1330 (canonical) for the same repository; DISC-523 covers the test file.

Notes: Rest-day handling persists as part of the template, matching the core spacing rule.

### PLAT-1698 Study session repository contract

What it does: Study session repository - one read-only pipeline for the API, CLI and MCP. It reads card columns (never content) for every card in scope, runs core's pure selector, then fetches labels for the picked cards only. It never writes a card, a schedule or a review. Reads are bounded: if more than `STUDY_SESSION_LIMITS.maxScan` cards are in scope the request is refused, because sampling would make "no card matched" ambiguous.

Repo placement: `packages/db/src/repos/study-session.ts` (168 lines).

Rules:

- Read-only pipeline shared by API, CLI and MCP.
- Scope scan reads card columns, never content; labels fetched only for picked cards.
- Selection is core's pure selector.
- Requests over `STUDY_SESSION_LIMITS.maxScan` cards in scope are refused rather than sampled.
- Never writes cards, schedules or reviews.

Acceptance:

- [x] Column-only scope scan with labels fetched for picks only
- [x] Core pure selector used
- [x] Over-limit requests refused instead of sampled
- [x] No writes

Baseline: Implemented. Study session repository shipped in packages/db.

Dependencies: study-session core DISC-1148; study-session route DISC-822.

Cross-references: Duplicate of DISC-824 (canonical) for the same subject.

Notes: Refusing oversized scopes keeps "no card matched" a trustworthy answer instead of a sampling artifact.

### PLAT-1699 Sync meta repository contract

What it does: Sync metadata repository - device-local cloud sync configuration, device roster, and deletion tombstones for distributed multi-device LWW sync. Operates over the RawSqliteHandle (`getRawDb`) and raises `ValidationError` from the review-service module for invalid config. Secret config keys are enumerated in a `SECRET_CONFIG_KEYS` set.

Repo placement: `packages/db/src/repos/sync-meta.ts` (335 lines).

Rules:

- Holds cloud sync config, the device roster and deletion tombstones for multi-device LWW sync.
- Secret config keys are explicitly enumerated in `SECRET_CONFIG_KEYS`.
- Invalid config raises `ValidationError`.
- Raw handle access via `getRawDb`.

Acceptance:

- [x] Sync config, device roster and tombstones persist
- [x] `SECRET_CONFIG_KEYS` enumerates secret config keys
- [x] LWW tombstones support multi-device deletion sync

Baseline: Implemented. Sync metadata repository shipped in packages/db.

Dependencies: sync module DISC-790; cloud-sync PLAT-1599; the device roster anchors device discovery (this lane's core concern).

Notes: This is the heart of the local-sync lane: the roster plus tombstones are what multi-device LWW reconciliation reads.

---

_Batch 150, file 2 of 3. Entries PLAT-1695 through PLAT-1699. Sources: packages/db/src/repos heads (social.ts, stats.ts, study-plan.ts, study-session.ts, sync-meta.ts), 2026-11-29._
