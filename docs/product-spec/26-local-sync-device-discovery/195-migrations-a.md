# Core contracts: schema migrations A (001 baseline through 005 sync and onboarding)

Grounded in `packages/db/src/migrations/00{1,2,3,4,5}-*.ts` (read this session). Per the standing rule these shipped migrations are described as-is and never renumbered.

### DISC-848 Migration 001 baseline contract

- **What it does:** 001-baseline.ts (23 lines) carries the column and index patches that used to live inline in ensureSchema, so pre-migration-runner databases gain them.
- **Repo placement:** `packages/db/src/migrations/001-baseline.ts`.
- **Rules:**
  - Adds revlog.retrievability (FSRS retrievability at review time for analytics and calibration), user_settings.ai_headers (JSON extra headers for the custom-endpoint AI provider), and images.data (base64 image bytes so uploads persist in the DB itself on webviews with no filesystem).
  - Creates four indexes: cards (suspended, due), courses (track_id), units (course_id), lessons (unit_id).
  - Every step uses the idempotent helpers; re-running changes nothing.
- **Acceptance:**
  - [ ] A database missing all three columns gains exactly them and the four indexes.
  - [ ] A second run applies nothing.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/001-baseline.ts` shipped.
- **Dependencies:** PLAT-1341, PLAT-1342.
- **Notes:** Baseline is the compaction of the pre-runner era: one migration standing in for every inline patch that came before it.

### DISC-849 Migration 002 curriculum v2 contract

- **What it does:** 002-curriculum-v2.ts (35 lines) adds the LHCF import columns: stable slugs, rich lesson metadata, the course spec, and card source keys.
- **Repo placement:** `packages/db/src/migrations/002-curriculum-v2.ts`.
- **Rules:**
  - Adds tracks.slug; courses slug, subtitle, emoji, level, language, est_hours, spec, deck_id, and updated_at; units slug and description (plus further lesson columns in the remainder).
  - New tables (lesson_progress, course_project_stages, course_exam_attempts, certificates) need no steps here: they are created from schema.ts automatically; only columns on existing tables migrate.
  - Card source keys are what let re-imports update cards in place without losing FSRS history (the DISC-803 upsert guarantee).
- **Acceptance:**
  - [ ] A pre-002 courses table gains every listed column.
  - [ ] No step creates a table schema.ts already creates.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/002-curriculum-v2.ts` shipped.
- **Dependencies:** DISC-803, PLAT-1279, DISC-848.
- **Notes:** Slug stability here is the persistence half of the re-import contract.

### DISC-850 Migration 003 FTS search contract

- **What it does:** 003-fts-search.ts (143 lines) creates the FTS5 shadow tables for notes, cards, lessons, highlights, and ideas, kept in sync by triggers and backfilled once.
- **Repo placement:** `packages/db/src/migrations/003-fts-search.ts`.
- **Rules:**
  - Feature-detects FTS5 first with a probe virtual table: if a future build omits FTS5, the migration bails out safely and search falls back to LIKE (PLAT-1320).
  - Pure SQLite throughout, so it runs identically on better-sqlite3 and the wasm driver.
  - Per surface: CREATE VIRTUAL TABLE IF NOT EXISTS, drop and recreate the insert, update, and delete triggers, and backfill by DELETE plus INSERT, so re-running is exact.
  - Idempotent: IF NOT EXISTS everywhere; backfills are delete-then-insert.
- **Acceptance:**
  - [ ] A build without FTS5 skips the whole migration without error.
  - [ ] After backfill, every note, card, lesson, highlight, and idea is findable through FTS.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/003-fts-search.ts` shipped.
- **Dependencies:** PLAT-1320, DISC-848.
- **Notes:** The probe is the contract: degrade to LIKE rather than fail a database open.

### DISC-851 Migration 004 FSRS and undo contract

- **What it does:** 004-fsrs-and-undo.ts (47 lines) adds per-deck FSRS presets, global personalized weights, and the append-only revlog_undos tombstones.
- **Repo placement:** `packages/db/src/migrations/004-fsrs-and-undo.ts`.
- **Rules:**
  - Adds decks.desired_retention, decks.fsrs_weights, and user_settings.fsrs_weights.
  - Creates revlog_undos (id, revlog_id, card_id, undone_at) with a unique index on revlog_id and an index on card_id: one undo per review, forever.
  - Rebuilds v_true_retention and v_daily_reviews so undone reviews drop out of both views and out of FSRS optimization, while revlog stays strictly append-only (the header cites the repo's Hard Rule #8, recorded descriptively).
- **Acceptance:**
  - [ ] A review with a revlog_undos row is excluded from v_true_retention.
  - [ ] The unique revlog_id index rejects a second undo of the same review.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/004-fsrs-and-undo.ts` shipped.
- **Dependencies:** PLAT-1304, DISC-330, DISC-848.
- **Notes:** This is the schema root of the undo semantics that DISC-800 and PLAT-1329 enforce in queries.

### DISC-852 Migration 005 sync and onboarding contract

- **What it does:** 005-sync-and-onboarding.ts (35 lines) adds cloud sync tombstones, device-local sync configuration, and onboarding plus sidebar preferences.
- **Repo placement:** `packages/db/src/migrations/005-sync-and-onboarding.ts`.
- **Rules:**
  - Adds user_settings.onboarding_completed (default 0) and sidebar_collapsed_groups.
  - Creates sync_tombstones (table_name, record_key, deleted_at) with a unique index on (table_name, record_key): one tombstone per record, the deletion signal of DISC-461.
  - Creates sync_configs keyed on the singleton id default with provider none, empty config JSON, and encryption disabled by default; secrets in it never leave the device (PLAT-1331).
- **Acceptance:**
  - [ ] A duplicate tombstone for one record is rejected by the unique index.
  - [ ] A fresh sync_configs row reads provider none.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/005-sync-and-onboarding.ts` shipped.
- **Dependencies:** DISC-461, DISC-825, DISC-848.
- **Notes:** The tombstone key design (table name plus record key) is what makes LWW deletes mergeable across devices.
