# Platform Spec Entries - DB Second Pass B

Platform-specific entries for the platform-specific lane. Batch 170, file 2 of 3: the SP parity migrations and the prototype-exemplar ledger. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1840 Migration 029 prototype exemplar contract

What it does: Migration 029 - prototype-exemplar: an append-only ledger of completed categorization sessions (the header cites Rosch 1975 / Nosofsky 1986, recorded descriptively). One row per finished session: the raw submission (trials_json), the engine's evaluation telemetry (metrics_json), and the hoisted accuracy real for day-bucketed stats. Append-only (the header cites rule 8, recorded descriptively): a completed session is a completed event; there is no UPDATE/DELETE path anywhere, so the History feed is an honest record of what the learner actually did.

Repo placement: `packages/db/src/migrations/029-prototype-exemplar.ts`.

Rules:

- Append-only: no UPDATE or DELETE path exists.
- accuracy is hoisted to a real column for day-bucketed stats; the rest stays in JSON.

Acceptance:

- [x] Append-only session ledger with hoisted accuracy

Baseline: Implemented. Migration 029 shipped.

Dependencies: prototype/exemplar studio entries (the session producer).

Cross-references: Duplicate of DISC-876 (canonical) for the same subject under a spelling variant.

Notes: The no-update rule is what makes the History feed trustworthy.

### PLAT-1841 Migration 031 SP tasks contract

What it does: Migration 031 - sp-tasks (the header cites S3-01, recorded descriptively): Super Productivity parity core, the task system. Batch A of the SP parity schema: task projects, tags, the task items themselves (with SP's subtask one-nesting-level parent, per-day time maps, won't-do state), repeat configs, per-task reminders, and the item-tag link table.

Repo placement: `packages/db/src/migrations/031-sp-tasks.ts`.

Rules:

- Subtasks nest exactly one level (parent reference on the item).
- Per-day time maps and won't-do state live on the item row.
- Item-tag links are a separate table.

Acceptance:

- [x] SP parity core task schema (batch A)

Baseline: Implemented. Migration 031 shipped.

Dependencies: DISC-529 SP tasks core repository contract; PLAT-1842 (batch B).

Cross-references: Duplicate of DISC-878 (canonical) for the same subject under a spelling variant.

Notes: Batch A carries the entities; batch B carries their logs and views.

### PLAT-1842 Migration 032 SP views contract

What it does: Migration 032 - sp-views (the header cites S3-02, recorded descriptively): SP parity batch B, the batch-A companions: per-task time logs, task list sections, attachments, the young/old archive tiers, simple counters (plus their daily logs, which the header records the S3-31/S3-90 streak math needs), per-day metric records (with the evaluation-sheet fields S3-50 renders), and saved task views/boards.

Repo placement: `packages/db/src/migrations/032-sp-views.ts`.

Rules:

- Time logs are per-task append-only rows.
- Archive has two tiers: young and old.
- Counter daily logs exist because streak math reads them.

Acceptance:

- [x] SP parity companion schema (batch B)

Baseline: Implemented. Migration 032 shipped.

Dependencies: PLAT-1841 (batch A); counter route DISC-1276 family.

Cross-references: Duplicate of DISC-879 (canonical) for the same subject under a spelling variant.

Notes: The streak dependency is recorded in the header: daily logs are not optional.

---

_Batch 170, file 2 of 3. Entries PLAT-1840 through PLAT-1842. Sources: packages/db/src/migrations heads (029-prototype-exemplar.ts, 031-sp-tasks.ts, 032-sp-views.ts), 2026-11-29._
