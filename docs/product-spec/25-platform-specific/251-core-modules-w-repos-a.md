# Platform Spec Entries - Core Modules W and Repos A

**Status:** reachable - `packages/core/src/weekly.ts` exists and the import graph reaches it; `packages/core/tests/weekly.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 146, file 2 of 3: the last three core modules (weekly, workload, world), then the packages/db repositories vein opens. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1665 Weekly review report contract

What it does: Weekly review report - pure math over plain query rows with no DB imports. The server hands raw rows in (revlog, xp_events, focus_sessions, cards, streaks) and the module buckets every timestamped row by the user's LOCAL day via `dayKey(date, offsetMinutes)` - the same timezone convention every other day-bucketed surface uses (`Date#getTimezoneOffset()` semantics: minutes to ADD to local time to get UTC, negative east of UTC). Everything is deterministic for a given `(raw, today, now)`.

Repo placement: `packages/core/src/weekly.ts` (657 lines).

Rules:

- Pure math over plain rows; no DB imports - the server passes raw rows in.
- Day bucketing is by the user's local day via `dayKey(date, offsetMinutes)`.
- Offset semantics follow `Date#getTimezoneOffset()`: minutes to add to local time to get UTC, negative east of UTC - one convention across all day-bucketed surfaces.
- Deterministic for a given `(raw, today, now)`.

Acceptance:

- [x] Report computed from raw rows passed in (revlog, xp_events, focus_sessions, cards, streaks)
- [x] Local-day bucketing via `dayKey(date, offsetMinutes)` with getTimezoneOffset semantics
- [x] Deterministic for a given `(raw, today, now)`
- [x] No DB imports in the module

Baseline: Implemented. Weekly review report shipped in packages/core.

Dependencies: the same `dayKey` convention as streaks PLAT-1588 and other day-bucketed surfaces; weekly-report route surface.

Notes: The single offset convention is the cross-module invariant that keeps every day-boundary surface in agreement.

### PLAT-1666 Workload balancer contract

What it does: Workload Balancer - load smoothing, easy days and backlog catch-up for spaced repetition. Load smoothing eliminates review spikes by shifting due dates within a safe fuzz tolerance window (plus/minus 5% of interval, capped at 2 days) so retention is not compromised. Easy days reduce or eliminate review load on selected weekdays (for example weekends). Backlog recovery reschedules accumulated overdue backlogs into manageable daily slices.

Repo placement: `packages/core/src/workload.ts` (223 lines).

Rules:

- Load smoothing shifts due dates within a fuzz window of +/- 5% of interval, capped at 2 days.
- The fuzz window is the retention-safety bound; smoothing never exceeds it.
- Easy days reduce or eliminate load on selected weekdays.
- Backlog recovery spreads overdue backlogs into manageable daily slices.

Acceptance:

- [x] Load smoothing with +/- 5% fuzz capped at 2 days
- [x] Easy days reducing or eliminating load on chosen weekdays
- [x] Backlog recovery rescheduling overdue work into daily slices

Baseline: Implemented. Workload balancer shipped in packages/core.

Dependencies: scheduling constants PLAT-1545; workload repo in packages/db.

Notes: The 5%-capped-at-2-days window is the exact smoothing bound surfaces must not widen.

### PLAT-1667 World engine barrel contract

What it does: World barrel - the 3D low-poly world with a verified coins economy and timers. Re-exports types, verification, ledger, catalog and procedural generation modules.

Repo placement: `packages/core/src/world/index.ts` (8-line barrel).

Rules:

- Barrel exports types, verification, ledger, catalog, procedural.
- The coins economy is verified - verification is part of the export surface.

Acceptance:

- [x] `world/index.ts` re-exports types, verification, ledger, catalog, procedural
- [x] Coins economy carries a verification module

Baseline: Implemented. World engine shipped in packages/core.

Dependencies: world repo in packages/db; games surfaces.

Notes: Thin barrel entry; the five submodules carry the substance.

### PLAT-1668 Arena run repository contract

What it does: Review Arena run repository - the arena's persistent record. One row per settled session, keyed by the settlement idempotency key (`referenceId`, shared with the coin ledger): a replayed settlement is a no-op here exactly as it is a no-op for coin minting, so history and economy can never disagree about whether a run happened.

Repo placement: `packages/db/src/repos/arena.ts` (559 lines).

Rules:

- One row per settled session, keyed by `referenceId`.
- `referenceId` is the settlement idempotency key shared with the coin ledger.
- Replayed settlements are no-ops in both the run repository and the coin ledger.

Acceptance:

- [x] Arena runs persist one row per settled session keyed by `referenceId`
- [x] Idempotency key shared with the coin ledger
- [x] Replayed settlement is a no-op in history and in coin minting

Baseline: Implemented. Arena repository shipped in packages/db.

Dependencies: arena engine PLAT-1610 (core); the coin ledger's shared idempotency key.

Cross-references: DISC-794 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: The shared-key design is the consistency guarantee between game history and economy.

### PLAT-1669 Audio repository contract

What it does: Audio and voice DB repository. Provides queries for due-cards audio scripts and hands-free commute session logs. Uses `rowLimit` for bounded reads and card text helpers (`cardAnswerText`, `cardFrontText`, `CardContent`) from @learning-hub/core.

Repo placement: `packages/db/src/repos/audio.ts` (134 lines).

Rules:

- Queries cover due-cards audio scripts and commute session logs.
- Reads bounded by `rowLimit`.
- Card text extraction goes through the core helpers (`cardAnswerText`, `cardFrontText`), not ad-hoc field access.

Acceptance:

- [x] Due-cards audio script queries and commute session log queries exist
- [x] Bounded reads via `rowLimit`
- [x] Card text via core `CardContent` helpers

Baseline: Implemented. Audio repository shipped in packages/db.

Dependencies: audio domain PLAT-1612 (core); `rowLimit` limits module PLAT-1611 in packages/db.

Cross-references: DISC-795 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Commute-mode queries are part of this repo, not a separate surface.

---

_Batch 146, file 2 of 3. Entries PLAT-1665 through PLAT-1669. Sources: packages/core/src heads (weekly.ts, workload.ts, world/), packages/db/src/repos heads (arena.ts, audio.ts), 2026-11-29._
