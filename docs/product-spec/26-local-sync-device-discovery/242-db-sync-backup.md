# Device sync: db sync and backup engines (smart merge, cloud sync, push, backup, paths)

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/{sync.ts,cloud-sync.ts,push.ts,backup.ts,paths.ts}` (read this session).

### DISC-1081 Smart Merge sync contract

- **What it does:** `packages/db/src/sync.ts` (1252 lines) is the non-destructive multi-device Smart Merge (`mergeBackup`) plus the device-local cloud sync configuration repository.
- **Repo placement:** `packages/db/src/sync.ts`.
- **Rules:**
  - Append-only event tables (revlog, revlog_undos, xp_events, elo_events, friction_events, course_exam_attempts) are strictly union-merged: zero rows ever deleted or overwritten (the header's hard-rule citation is recorded descriptively).
  - Concurrent offline reviews on the same card union into revlog and replay chronologically through `rescheduleCardHistory`, producing the exact FSRS-6 memory state from the combined log.
  - Colliding autoincrement ids created independently offline remap via topological parent-to-child foreign-key idMap translation.
- **Acceptance:**
  - [ ] Merging never deletes or overwrites event rows.
  - [ ] Combined logs replay to the exact FSRS state.
- **Baseline:** [x] Implemented: `packages/db/src/sync.ts` shipped.
- **Dependencies:** ts-fsrs Reschedule; schema.
- **Cross-references:** Duplicate of DISC-835 (canonical) for the same subject under a spelling variant. PLAT-1266 covers the same subject.
- **Notes:** The heart of this folder's namesake feature.

### DISC-1082 Cloud sync engine contract

- **What it does:** `packages/db/src/cloud-sync.ts` (727 lines) is the runtime-neutral serverless cloud sync engine over an injectable fetch.
- **Repo placement:** `packages/db/src/cloud-sync.ts`.
- **Rules:**
  - Free providers supported: Dropbox (with optional refresh token), GitHub (secret gist or private repo via PAT), Google Drive (appDataFolder or root file), WebDAV (Nextcloud, Koofr, Fastmail, Box, Synology, self-hosted GET/PUT).
  - Outbound payloads come from `backupAll()`, which strips sync_configs, ai_api_key, and ai_headers.
- **Acceptance:**
  - [ ] Payloads never contain credentials.
  - [ ] Fetch is injected per runtime.
- **Baseline:** [x] Implemented: `packages/db/src/cloud-sync.ts` shipped.
- **Dependencies:** `networkFetch` injection; backupAll.
- **Cross-references:** Duplicate of DISC-452 (canonical) for the same module; PLAT-1281 covers the same module.
- **Notes:** Engine behind the sync route in DISC-991.

### DISC-1083 Schema push script contract

- **What it does:** `packages/db/src/push.ts` (25 lines) is the idempotent schema and migration push behind `npm run db:push`.
- **Repo placement:** `packages/db/src/push.ts`.
- **Rules:**
  - Uses the same runtime DDL (`ensureSchemaTables`, `ensureSchemaIndexes`), versioned migration runner, and view generator as `getRawDb()`, avoiding drizzle-kit push crashes when SQLite views (v_true_retention, v_daily_reviews, v_xp_daily) or FTS5 virtual tables already exist.
- **Acceptance:**
  - [ ] Push is idempotent over existing views and FTS tables.
- **Baseline:** [x] Implemented: `packages/db/src/push.ts` shipped.
- **Dependencies:** `./index`.
- **Cross-references:** Duplicate of PLAT-1333 (canonical) for the same subject.
- **Notes:** One code path for CLI push and runtime open.

### DISC-1084 Backup restore engine contract

- **What it does:** `packages/db/src/backup.ts` (311 lines) is whole-database backup and restore.
- **Repo placement:** `packages/db/src/backup.ts`.
- **Rules:**
  - `backupAll` dumps every schema table into a plain-JSON envelope (version, exportedAt, tables) with raw SQLite rows, the exact bytes that round-trip back; `restoreAll` validates with zod, then truncates and reinserts inside one transaction with `PRAGMA defer_foreign_keys`, inserting rows with explicit ids so append-only event tables keep theirs.
- **Acceptance:**
  - [ ] Restore runs in one transaction.
  - [ ] Event ids survive the round-trip.
- **Baseline:** [x] Implemented: `packages/db/src/backup.ts` shipped.
- **Dependencies:** zod; schema.
- **Notes:** Serves the backup route in DISC-1032.

### DISC-1085 Database path resolution contract

- **What it does:** `packages/db/src/paths.ts` (35 lines) resolves the SQLite database path.
- **Repo placement:** `packages/db/src/paths.ts`.
- **Rules:**
  - Priority: an explicit argument (workers inject a Tauri-provided path this way), then the LEARNING_HUB_DB env var, then a walk up from cwd to the repo root (the package.json containing workspaces) to <repo>/data/learning-hub.db.
- **Acceptance:**
  - [ ] Explicit paths short-circuit all discovery.
- **Baseline:** [x] Implemented: `packages/db/src/paths.ts` shipped.
- **Dependencies:** node:fs, node:path.
- **Cross-references:** Duplicate of DISC-371 (canonical) for the same module; PLAT-1335 covers the same module.
- **Notes:** Node-side only; the wasm driver gets its path injected.
