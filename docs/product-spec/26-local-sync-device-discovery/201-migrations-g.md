# Core contracts: schema migrations G (029 prototype-exemplar through 033 max focus sessions)

Grounded in `packages/db/src/migrations/02{9}-*.ts` and `03{0,1,2,3}-*.ts` (read this session). Shipped migrations are described as-is and never renumbered.

### DISC-876 Migration 029 prototype-exemplar contract

- **What it does:** 029-prototype-exemplar.ts (35 lines) creates the append-only ledger of completed categorization sessions.
- **Repo placement:** `packages/db/src/migrations/029-prototype-exemplar.ts`.
- **Rules:**
  - One row per finished session: the raw submission (trials_json), the engine's evaluation telemetry (metrics_json), and the hoisted accuracy real for day-bucketed stats.
  - Append-only with no update or delete path anywhere, so the History feed is an honest record of what the learner actually did (DISC-819).
  - Additive and backfill-safe; the header cites Rosch 1975 and Nosofsky 1986 and the repo's rules 8 and 4, recorded descriptively.
- **Acceptance:**
  - [ ] The table carries no updated_at and no update path exists in the repo.
  - [ ] accuracy is a hoisted real column, not buried in JSON.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/029-prototype-exemplar.ts` shipped.
- **Dependencies:** DISC-819, DISC-873, DISC-848.
- **Cross-references:** PLAT-1840 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The hoisted accuracy column is the pragmatist's concession: stats read a real, history reads the JSON.

### DISC-877 Migration 030 learner profile contract

- **What it does:** 030-learner-profile.ts (22 lines) adds user_settings.learner_profile: the onboarding readiness profile.
- **Repo placement:** `packages/db/src/migrations/030-learner-profile.ts`.
- **Rules:**
  - The JSON column holds the profile derived from the first-run questionnaire or chosen preset: trait vector, archetype, and the appliedKnobs snapshot the profile recommended.
  - appliedKnobs is display and undo only; the knobs themselves live in their own columns.
  - No backfill: absent means no profile yet, and every consumer must treat the column as optional.
- **Acceptance:**
  - [ ] A missing profile reads as NULL and every consumer handles it.
  - [ ] appliedKnobs never drives knob state; the dedicated columns do.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/030-learner-profile.ts` shipped.
- **Dependencies:** DISC-852, DISC-848.
- **Notes:** Snapshot-versus-source separation keeps the profile a readable artifact instead of a second source of truth.

### DISC-878 Migration 031 sp-tasks contract

- **What it does:** 031-sp-tasks.ts (108 lines) is batch A of the task system schema: projects, tags, task items, repeat configs, reminders, and the item-tag link table.
- **Repo placement:** `packages/db/src/migrations/031-sp-tasks.ts`.
- **Rules:**
  - Task items carry the one-nesting-level subtask parent, per-day time maps, and the wont-do state.
  - Fresh databases get these tables from schema.ts; this migration only brings existing databases up to that shape, every statement IF NOT EXISTS, a no-op on fresh databases and re-runnable on migrated ones.
  - The DDL carries FOREIGN KEY clauses to match the generated DDL, but SQLite does not enforce them unless the pragma is on; the task repos own integrity (DISC-826) so both fresh and migrated databases behave identically.
  - The header cites the repo's S3-01, S3-02, and S3-15 tickets and TASKS.md Epic 3, recorded descriptively.
- **Acceptance:**
  - [ ] On a fresh database the migration applies nothing.
  - [ ] On a pre-031 database every batch A table appears.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/031-sp-tasks.ts` shipped.
- **Dependencies:** DISC-826, DISC-848.
- **Cross-references:** PLAT-1841 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The integrity note is the important part: identical behavior is guaranteed by the repos, not by pragma luck.

### DISC-879 Migration 032 sp-views contract

- **What it does:** 032-sp-views.ts (101 lines) is batch B: time logs, sections, attachments, archive tiers, counters with daily logs, metric records, and saved views and boards.
- **Repo placement:** `packages/db/src/migrations/032-sp-views.ts`.
- **Rules:**
  - Counter daily logs feed the streak math; metric records carry the evaluation-sheet fields; saved views and boards persist the task surfaces.
  - Link columns are plain integers plus indexes (the batch A convention); the repos own referential integrity.
  - Same freshness contract as 031: IF NOT EXISTS everywhere, fresh databases unaffected.
  - The header cites the repo's S3-24, S3-31, S3-44, S3-50, and S3-90 tickets, recorded descriptively.
- **Acceptance:**
  - [ ] Every batch B table exists after the run on a pre-032 database.
  - [ ] Counters and their daily logs are separate tables as documented.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/032-sp-views.ts` shipped.
- **Dependencies:** DISC-878, DISC-826, DISC-848.
- **Cross-references:** PLAT-1842 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The young and old archive tiers land here; the archive pass logic lives in core (DISC-827).

### DISC-880 Migration 033 max focus sessions contract

- **What it does:** 033-max-focus-sessions.ts (28 lines) extends focus_sessions with the Max Focus lock-state columns the core session state machine persists.
- **Repo placement:** `packages/db/src/migrations/033-max-focus-sessions.ts`.
- **Rules:**
  - state is the lock phase: locked, cooldown, can_confirm, or ended.
  - tier records the enforcement tier reached: owner, accessibility, windows-admin, or windows-basic.
  - exit_reason logs the reason for an early exit through the PIN-gated flow.
  - hard_cap_at is the absolute hard-cap timestamp: the session auto-unlocks past it regardless of PIN or timer state, the safety guarantee (PLAT-1303).
  - The header cites the repo's M2-03 ticket, recorded descriptively.
- **Acceptance:**
  - [ ] All four columns exist with the documented value sets.
  - [ ] hard_cap_at is writable independently of the lock columns.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/033-max-focus-sessions.ts` shipped.
- **Dependencies:** PLAT-1303, DISC-854, DISC-848.
- **Notes:** hard_cap_at in the schema is the no-lockout-ever guarantee made structural.
