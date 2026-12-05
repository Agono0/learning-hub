# Device & Sync Spec Entries - DB Repositories J

**Status:** reachable - `packages/db/src/repos/quotes.ts` exists and the import graph reaches it; `packages/db/tests/quotes-source-rotation.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 149, file 2 of 3: packages/db repositories (quotes, readiness, reading, reminders, retention-planner). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1176 Quotes repository contract

What it does: Quotes repository - motivational quotes (seeded or user-added) with historical context, daily deterministic selection (the header cites Ryan and Deci's SDT autonomy/motivation, recorded descriptively), and favorites. Daily selection uses core `dailyQuote` and `dayKey` with the core `QuoteLike` shape; soft deletes via `pendingTombstone`.

Repo placement: `packages/db/src/repos/quotes.ts` (169 lines).

Rules:

- Quotes are seeded or user-added, with historical context and favorites.
- Daily selection goes through core `dailyQuote` with `dayKey` - the deterministic, no-shared-state pick.
- Rows satisfy the core `QuoteLike` shape.
- Soft deletes via `pendingTombstone`.

Acceptance:

- [x] Seeded and user-added quotes persist with favorites
- [x] Daily selection via core `dailyQuote`/`dayKey`
- [x] Soft deletes via `pendingTombstone`

Baseline: Implemented. Quotes repository shipped in packages/db.

Dependencies: quotes core PLAT-1652 (the deterministic pick this repo feeds).

Cross-references: DISC-821 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Because the pick is deterministic, the repo's job is storage; any host can recompute the day's quote from the same rows.

### DISC-1177 Readiness repository contract

What it does: Exam readiness repository - read-only projections the readiness forecast needs. No writes. The forecast itself is pure and lives in core (`buildReadinessReport`, `parseExamDate`).

Repo placement: `packages/db/src/repos/readiness.ts` (210 lines).

Rules:

- Read-only projections; no writes of any kind.
- Forecast computation is core's pure `buildReadinessReport`.

Acceptance:

- [x] Read-only projections for the readiness forecast
- [x] Core `buildReadinessReport`/`parseExamDate` used
- [x] No writes

Baseline: Implemented. Readiness repository shipped in packages/db.

Dependencies: readiness core PLAT-1653.

Cross-references: DISC-522 pins the test file.

Notes: Another instance of the read-only projection pattern: repo gathers, core computes.

### DISC-1178 Reading repository contract

What it does: Reading repository - incremental reading (SuperMemo / Wozniak 1999), Readwise-style highlight resurfacing and spaced triage, and Robinson's SQ3R active reading sessions (Robinson 1946, recorded descriptively). Bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/reading.ts` (517 lines).

Rules:

- Persists incremental reading state, highlights with triage, and SQ3R sessions.
- Three families in one repo: incremental reading, highlight resurfacing/triage, SQ3R.
- Bounded reads via `rowLimit`.
- Research citations recorded descriptively.

Acceptance:

- [x] Incremental reading state persists
- [x] Highlight resurfacing and spaced triage persist
- [x] SQ3R sessions persist
- [x] Bounded reads via `rowLimit`

Baseline: Implemented. Reading repository shipped in packages/db.

Dependencies: reading pipeline core PLAT-1654; reading route PLAT-1316.

Cross-references: Duplicate of DISC-823 (canonical) for the same repository; DISC-524 covers the test file.

Notes: The three families share the repo because highlights and triage are stages of the same reading pipeline.

### DISC-1179 Reminders repository contract

What it does: Reminders repository. Persists reminder preferences, aggregates user learning facts for scheduling, and maintains the append-only audit trail for dispatched notifications and user clicks. Bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/reminders.ts` (360 lines).

Rules:

- Persists reminder preferences.
- Aggregates learning facts the core planner needs for scheduling decisions.
- Dispatch and click audit trail is append-only.
- Bounded reads via `rowLimit`.

Acceptance:

- [x] Reminder preferences persist
- [x] Learning-fact aggregation for the core planner
- [x] Append-only dispatch/click audit trail

Baseline: Implemented. Reminders repository shipped in packages/db.

Dependencies: reminders core PLAT-1656 (the calm planner consuming these facts).

Cross-references: Duplicate of PLAT-1316 (canonical) for the same repository; DISC-525 covers the test file.

Notes: The append-only audit is what makes the anti-nag dedupe auditable after the fact.

### DISC-1180 Retention planner repository contract

What it does: Retention Planner read repository. Pure reads: cards, active revlog and the retention/weights currently in force. Writes nothing. Core types (`PlannerCard`) and the `MAX_CARDS_READ` bound come from core.

Repo placement: `packages/db/src/repos/retention-planner.ts` (97 lines).

Rules:

- Pure reads only: cards, active revlog, in-force retention/weights.
- Writes nothing.
- Read volume bounded by core `MAX_CARDS_READ`; `PlannerCard` typing from core.

Acceptance:

- [x] Read-only over cards, active revlog and in-force weights
- [x] `MAX_CARDS_READ` bound from core applied
- [x] No writes

Baseline: Implemented. Retention planner repository shipped in packages/db.

Dependencies: retention-planner core PLAT-1658.

Notes: The in-force-weights read is what keeps simulations honest: they run against the model actually in use.

---

_Batch 149, file 2 of 3. Entries DISC-1176 through DISC-1180. Sources: packages/db/src/repos heads (quotes.ts, readiness.ts, reading.ts, reminders.ts, retention-planner.ts), 2026-11-29._
