# Core contracts: schema migrations F (024 cognitive expansion through 028 notification center)

Grounded in `packages/db/src/migrations/02{4,5,6,7,8}-*.ts` (read this session). Shipped migrations are described as-is and never renumbered.

### DISC-871 Migration 024 ultimate cognitive expansion contract

- **What it does:** 024-ultimate-cognitive-expansion.ts (104 lines) creates the six cognitive-expansion tables in one migration.
- **Repo placement:** `packages/db/src/migrations/024-ultimate-cognitive-expansion.ts`.
- **Rules:**
  - Creates circadian_audio_sessions (deck_id references decks with ON DELETE SET NULL), tmr_cues for nocturnal acoustic reactivation, concept_dag_nodes and concept_dag_edges for Bayesian graph knowledge tracing, cognitive_telemetry_events as append-only load telemetry, palace_3d_scenes for walkable 3D palaces, and dialectic_arena_debates for multi-agent debate sessions and verdicts.
  - The header cites Rasch and Born 2007 and Sweller's cognitive load theory as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Deleting a deck nulls circadian_audio_sessions.deck_id rather than cascading.
  - [ ] All six tables exist after the run.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/024-ultimate-cognitive-expansion.ts` shipped.
- **Dependencies:** PLAT-1305, DISC-816, DISC-799, DISC-848.
- **Notes:** Six features in one migration because they shipped in one phase; each table still stands alone.

### DISC-872 Migration 025 cognitive upsert keys contract

- **What it does:** 025-cognitive-upsert-keys.ts (71 lines) repairs databases created from a pre-release draft of 024 whose tmr_cues and palace_3d_scenes lack the unique keys the upserts need.
- **Repo placement:** `packages/db/src/migrations/025-cognitive-upsert-keys.ts`.
- **Rules:**
  - The defect: draft tables have a surrogate id primary key and no unique key on card_id or palace_id, and 024's CREATE TABLE IF NOT EXISTS left them alone, so every ON CONFLICT upsert failed with a constraint mismatch.
  - Feature-detected and idempotent: when the key column is already the primary key (every fresh database) nothing happens.
  - Otherwise duplicate rows collapse to the newest one per key with cue counters summed, so no replay history is lost, and the unique index the upserts need is created.
  - Never drops a table or column (the header cites the repo's ADR rule, recorded descriptively).
- **Acceptance:**
  - [ ] A fresh database runs this migration as a no-op.
  - [ ] A draft database gains the unique index with cue counters summed across collapsed duplicates.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/025-cognitive-upsert-keys.ts` shipped.
- **Dependencies:** DISC-871, PLAT-1305, DISC-848.
- **Notes:** This is the repair-migration pattern: detect the defect shape, converge it to the shipped shape, lose nothing.

### DISC-873 Migration 026 exposure events contract

- **What it does:** 026-exposure-events.ts (27 lines) creates the append-only exposure_events ledger for incidental vocabulary encounters.
- **Repo placement:** `packages/db/src/migrations/026-exposure-events.ts`.
- **Rules:**
  - Rows carry token, normalized, source_type (default reading), optional source_id and context_snippet, and created_at (PLAT-1301).
  - Append-only by design (the header cites the repo's Rule 8, recorded descriptively).
  - The header cites Krashen 1982 and 1985 and Nation 2001 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A row without an explicit source_type reads reading.
  - [ ] The table carries no updated_at: events are immutable.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/026-exposure-events.ts` shipped.
- **Dependencies:** PLAT-1301, DISC-848.
- **Notes:** No updated_at column is the DDL expression of append-only.

### DISC-874 Migration 027 haptics setting contract

- **What it does:** 027-haptics-setting.ts (17 lines) adds the persisted haptics_enabled user setting.
- **Repo placement:** `packages/db/src/migrations/027-haptics-setting.ts`.
- **Rules:**
  - The column defaults to 1 (ON), which was the shipped behavior, so nothing changes for existing users until they turn it off (the header marks this the repo's MASTER-FIX-PLAN F-06 item, recorded descriptively).
  - Additive and backfill-safe: existing rows receive the default.
  - The header notes the repo's own never-edit-after-shipping rule, recorded descriptively.
- **Acceptance:**
  - [ ] Every existing settings row reads haptics_enabled 1 after the run.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/027-haptics-setting.ts` shipped.
- **Dependencies:** PLAT-1254, DISC-848.
- **Notes:** Shipping an opt-out with the default matching current behavior is the zero-surprise way to add control.

### DISC-875 Migration 028 notification center contract

- **What it does:** 028-notification-center.ts (40 lines) adds the notification_prefs JSON column and the append-only notification_log.
- **Repo placement:** `packages/db/src/migrations/028-notification-center.ts`.
- **Rules:**
  - notification_prefs defaults to an empty JSON object, which derives from the pure catalog at read time, so adding channels later never needs another settings migration (DISC-814).
  - notification_log records every delivery decision, delivered and suppressed, with the reason, so the Notification Center history is transparent and searchable; append-only like reminder_log (the header cites the repo's rule 8 and rule 4, recorded descriptively).
  - Additive and backfill-safe.
- **Acceptance:**
  - [ ] A fresh settings row reads an empty prefs object that resolves to catalog defaults.
  - [ ] The log schema carries the decision and its reason.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/028-notification-center.ts` shipped.
- **Dependencies:** DISC-814, DISC-855, DISC-848.
- **Notes:** Logging suppressions with reasons is what makes the center trustworthy: silence is explained, not invisible.
