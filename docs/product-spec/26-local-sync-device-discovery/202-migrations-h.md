# Core contracts: schema migrations H (034 task columns through 037 drill lineage) and the registry close-out

Grounded in `packages/db/src/migrations/03{4,5,6,7}-*.ts` (read this session). Shipped migrations are described as-is and never renumbered.

### DISC-881 Migration 034 sp-task-columns contract

- **What it does:** 034-sp-task-columns.ts (25 lines) adds the three task follow-up columns: section_id, repeat-config title, and the real reminder offset storage.
- **Repo placement:** `packages/db/src/migrations/034-sp-task-columns.ts`.
- **Rules:**
  - task_items.section_id enables true section dividers in the Today list with headers inline and drag-into-section.
  - task_repeat_cfgs.title stores the optional user-facing rule title.
  - task_reminders.offset_ms is the real storage for relative reminder offsets; before it, the repo encoded offsets inside remind_at, and the repo keeps a legacy fallback so pre-034 rows keep resolving (DISC-826).
  - The header cites the repo's S3-08, S3-15, and S3-20 tickets and docs/SHARED_CHANGES.md, recorded descriptively.
- **Acceptance:**
  - [ ] A pre-034 relative reminder still resolves through the fallback path.
  - [ ] All three columns are nullable so existing rows need no backfill.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/034-sp-task-columns.ts` shipped.
- **Dependencies:** DISC-826, DISC-879, DISC-848.
- **Cross-references:** PLAT-1843 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The offset_ms story is the canonical encoding-migration: new real column, old encoding honored forever.

### DISC-882 Migration 035 task FTS contract

- **What it does:** 035-task-fts.ts (50 lines) creates the FTS5 shadow table for task search, mirroring the 003 house pattern exactly.
- **Repo placement:** `packages/db/src/migrations/035-task-fts.ts`.
- **Rules:**
  - Same contract as 003 (DISC-850): probe for FTS5, virtual table, sync triggers on insert, update, and delete, DELETE plus INSERT backfill; runs on both drivers; bails out safely to LIKE fallback.
  - Indexed text is title plus notes, the fields the core task search ranks on.
  - Non-drizzle object: excluded from the DDL-clone test helpers and from backup whitelists because FTS rows are derived data (the header cites the repo's AGENTS.md change-the-database section, recorded descriptively).
- **Acceptance:**
  - [ ] Task edits reflect in fts_task_items through the triggers.
  - [ ] A backup and restore need not carry the FTS rows.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/035-task-fts.ts` shipped.
- **Dependencies:** DISC-850, DISC-865, DISC-826.
- **Notes:** Derived-data exclusion from backup is a real contract: restore rebuilds the index from truth.

### DISC-883 Migration 036 arena session modifier contract

- **What it does:** 036-arena-session-modifier.ts (16 lines) adds arena_sessions.modifier: the daily modifier active when a run is issued.
- **Repo placement:** `packages/db/src/migrations/036-arena-session-modifier.ts`.
- **Rules:**
  - The modifier is stored at issue time so settlement replays with the same tuning even across a midnight boundary.
  - Additive and backfill-safe: existing runs get NULL, meaning no modifier, and no shipped build had runs before the column existed.
- **Acceptance:**
  - [ ] A run issued before midnight settles after midnight with the same modifier.
  - [ ] Pre-existing runs read NULL modifier.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/036-arena-session-modifier.ts` shipped.
- **Dependencies:** PLAT-1040, DISC-794, DISC-848.
- **Notes:** Storing the tuning with the run is the arena's replay honesty: settlement never depends on what day it is now.

### DISC-884 Migration 037 drill lineage contract

- **What it does:** 037-arena-session-drill-of.ts (15 lines) adds arena_sessions.drill_of_run_id: which settled run a weak-card drill rematches.
- **Repo placement:** `packages/db/src/migrations/037-arena-session-drill-of.ts`.
- **Rules:**
  - A run issued as a drill (the rematch parameter) records its source run so settlement can report per-card improvement against the original grades.
  - Additive and backfill-safe: existing runs get NULL, meaning not a drill.
  - This is the latest shipped migration; new migrations take the next number at implementation time.
- **Acceptance:**
  - [ ] A drill run reports improvement against its recorded source run.
  - [ ] Non-drill runs read NULL.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/037-arena-session-drill-of.ts` shipped.
- **Dependencies:** DISC-883, PLAT-1040, DISC-848.
- **Notes:** Lineage in the schema makes improvement measurable; without it a drill is just another run.

### DISC-885 Migration family close-out contract

- **What it does:** The 37 shipped migrations as a family: the invariants that hold across all of them.
- **Repo placement:** `packages/db/src/migrations/` (001 through 037), governed by the runner and registry contracts (PLAT-1341, PLAT-1342).
- **Rules:**
  - Every step is idempotent: addColumn no-ops when present, tables use IF NOT EXISTS, backfills are DELETE plus INSERT.
  - Fresh databases are built by schema.ts and runtime DDL; migrations only converge existing databases, so a fresh database runs all 37 as no-ops.
  - Append-only tables get no update or delete paths at the DDL level (missing updated_at columns, unique tombstone keys).
  - Additive and backfill-safe is the family default: existing rows keep their meaning under new defaults (haptics on, delayed feedback off, modifier null).
  - Repair migrations (025) converge defect shapes without dropping anything.
  - Anything derived (FTS shadow tables) is rebuildable and excluded from backup.
- **Acceptance:**
  - [ ] Running all 37 migrations on a fresh database changes nothing.
  - [ ] Running all 37 twice on an old database converges on the second run with zero new writes.
- **Baseline:** [x] Implemented: the family holds across migrations 001 through 037 as grounded in DISC-848 through DISC-884.
- **Dependencies:** PLAT-1341, PLAT-1342, PLAT-1336.
- **Notes:** This entry closes the migration family; new migrations get their own entries as they ship, numbered at implementation.
