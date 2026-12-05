# Database sync core: smart merge, backup envelope, cloud engine and channel sync

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/{sync,backup,cloud-sync,share-channel-sync}.ts` (headers and bodies read this session).

### DISC-449 Smart merge guarantees

- **What it does:** src/sync.ts implements `mergeBackup`, the non-destructive multi-device smart merge, plus the device-local cloud-sync configuration repository, under four stated guarantees.
- **Repo placement:** `packages/db/src/sync.ts`.
- **Rules:**
  - Guarantee 1: append-only event tables (revlog, revlog_undos, xp_events, elo_events, friction_events, course_exam_attempts, study_coin_ledger, cognitive_telemetry_events, circadian_audio_sessions, dialectic_arena_debates, exposure_events, ei_attempts, rif_audits) are strictly union-merged: zero rows are ever deleted or overwritten (the repo header cites its Hard Rule 8 here, recorded as the repo's own stated convention).
  - Guarantee 2: concurrent offline reviews on the same card union into revlog and replay chronologically through core's `rescheduleCardHistory` (ts-fsrs Reschedule), producing the exact FSRS-6 memory state from the combined review log.
  - Guarantee 3: colliding autoincrement ids created independently offline remap cleanly via topological parent-to-child foreign-key `idMap` translation.
  - Guarantee 4: device-local secrets (`sync_configs`, `user_settings.ai_api_key`, `user_settings.ai_headers`, the `online_identity` key pair) never leave the device and are never wiped by incoming sync payloads.
  - The merge reports a `MergeResult` (tablesProcessed, inserted, updated, tombstoned, rescheduledCards) so every merge is auditable.
- **Acceptance:**
  - [ ] Merging two devices that both reviewed one card offline yields one revlog union and the FSRS-6 state of the combined log.
  - [ ] No merge ever deletes or overwrites a row in the append-only set.
  - [ ] After a merge, the local ai_api_key and online_identity are byte-identical to before.
- **Baseline:** [x] Implemented: `packages/db/src/sync.ts` shipped.
- **Dependencies:** DISC-360, DISC-374, DISC-386.
- **Notes:** Replay-through-FSRS is what makes merge mathematically safe: the combined log, not either device's cached state, is the truth.

### DISC-450 Merge skip and dedupe policy

- **What it does:** src/sync.ts decides which tables never merge, which rows collapse as duplicates, and how rows identify across devices.
- **Repo placement:** `packages/db/src/sync.ts` (SKIP_TABLES, EXACT_DEDUPE_TABLES, `computeRecordNaturalKey`).
- **Rules:**
  - SKIP_TABLES never merge in: `schema_migrations` (schema version is local), `sync_configs` (device-local credentials), `focus_bridge` (device-local focus state), `online_identity` (device-local key pair), `push_subscriptions` (this browser's Web Push endpoint and keys: never exported, never merged in), and `online_prefs` (per-device presence prefs, a singleton where merging added a second row).
  - EXACT_DEDUPE_TABLES (quick_captures, task_views, task_time_logs, task_reminders, task_attachments, simple_counter_logs) collapse rows identical in every non-id column; these are leaf tables where identical means duplicate.
  - Natural keys identify rows across devices: decks by name, cards by deck plus sourceKey (or deck plus type plus content when no sourceKey), notes by title, note_links by their endpoint pair.
  - Card-pair rows key order-independently (`pairIds`), because ids are remapped per device and the smaller id may change between devices.
  - Conflict timestamps follow a fixed precedence: updated_at, then completed_at, unlocked_at, issued_at, reviewed_at, created_at; the first present wins.
- **Acceptance:**
  - [ ] A payload containing push_subscriptions or online_identity rows leaves the local rows untouched.
  - [ ] Two devices' identical task_time_logs merge to one row each, not two.
  - [ ] A card pair (5,9) on device A and (9,5) after remap on device B dedupe to one row.
- **Baseline:** [x] Implemented: `packages/db/src/sync.ts` shipped.
- **Dependencies:** DISC-449, DISC-386.
- **Notes:** Every SKIP_TABLES entry names its reason in the source; new entries must carry the same justification.

### DISC-451 Backup envelope contract

- **What it does:** src/backup.ts implements whole-database backup and restore: `backupAll` dumps every schema table into a plain-JSON envelope, and `restoreAll` validates and reinserts it in one transaction.
- **Repo placement:** `packages/db/src/backup.ts`.
- **Rules:**
  - Rows are the raw SQLite rows (DB column names, booleans as 0/1, JSON columns as their stored TEXT): the exact bytes that round-trip back through `restoreAll`, with no field renaming in either direction.
  - The envelope is `{ version, exportedAt, tables }`; `BACKUP_VERSION` is 1, and restore accepts only versions from 1 to the current version: a newer backup may carry semantics a destructive whole-DB restore would misread, so it is rejected, not attempted.
  - Restore validates the envelope with zod at the boundary, then truncates and reinserts everything inside ONE transaction with `PRAGMA defer_foreign_keys` keeping FK checks until commit.
  - Rows insert with their explicit ids, so append-only event tables (revlog, xp_events, elo_events) keep their ids across a restore.
  - The module is driver-agnostic over the structural `RawSqliteHandle`: better-sqlite3 and the sqlite-wasm shim both work, and tests can target a throwaway connection.
- **Acceptance:**
  - [ ] A backup restored into an empty database reproduces every row with its original id.
  - [ ] A backup with version above `BACKUP_VERSION` is rejected with the unsupported-version error.
  - [ ] A restore that fails mid-way leaves the database untouched.
- **Baseline:** [x] Implemented: `packages/db/src/backup.ts` shipped.
- **Dependencies:** DISC-374, DISC-449.
- **Notes:** The version ceiling is the safety valve for a destructive operation; raising it requires understanding the newer envelope's semantics first.

### DISC-452 Cloud sync engine contract

- **What it does:** src/cloud-sync.ts is the runtime-neutral serverless cloud sync engine: push and pull over an injectable `fetch`, against free providers only.
- **Repo placement:** `packages/db/src/cloud-sync.ts`.
- **Rules:**
  - Fetch is injected (`networkFetch` in the Web/Tauri worker, `globalThis.fetch` in Node CLI/MCP); the engine never binds itself to one runtime's network stack.
  - Supported providers are all free tiers: Dropbox (content download/upload endpoints, optional refresh token), GitHub (secret gist or private repo Contents API via a personal access token), Google Drive (`appDataFolder` or a root Drive file, optional refresh token), and WebDAV (Nextcloud, Koofr, Fastmail, Box, Synology, self-hosted GET/PUT).
  - Outbound payloads come from `backupAll()`, which strips `sync_configs`, `ai_api_key`, and `ai_headers`; credentials never leave the device inside a sync payload.
  - When `encryptionEnabled` is set, payloads encrypt before upload with AES-256-GCM (PBKDF2-SHA256, 210,000 iterations) in core; the envelope format is detected with core's `isEncryptedSyncEnvelope` on pull.
  - Push and pull report revisions (`ProviderPushResult` / `ProviderPullResult`) so conflict detection uses the provider's own versioning.
- **Acceptance:**
  - [ ] A pushed payload contains no sync_configs or API key material (payload inspection test).
  - [ ] An encrypted pull detects the envelope and decrypts with the configured key.
  - [ ] The same engine runs in the worker and in Node against a stubbed fetch.
- **Baseline:** [x] Implemented: `packages/db/src/cloud-sync.ts` shipped.
- **Dependencies:** DISC-451, DISC-449, PLAT-938 (fetch policy on the web side).
- **Cross-references:** PLAT-1281 and DISC-1082 are duplicate entries for the same module (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Free providers only is a product rule, not a limitation: sync must never add a paid dependency to a free app.

### DISC-453 Channel host-side sync helper

- **What it does:** src/share-channel-sync.ts runs one channel sync over HTTP, shared by the headless server routes, the MCP tools, and the CLI so all three hosts behave identically.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`.
- **Rules:**
  - One path for every host: fetch the manifest from the channel's recorded host, refresh the dashboard view fields, then run the learner-state-preserving merge through core's SyncCoordinator.
  - Fetch is injected so runtimes without a global fetch supply their own.
  - Transport options default to none: https only, no loopback; the only supported opt-in is loopback for local dev and tests, and a caller must derive it from an explicit local setting, never from request input.
  - Failures record a `SyncRecord` with the error code, message, and the subscription's current local version, so the dashboard shows a failed sync, not a silent gap.
  - The merge preserves learner state: syncing new channel content never resets the learner's progress on mirrored items.
- **Acceptance:**
  - [ ] Headless server, MCP, and CLI produce identical subscription state after syncing the same channel.
  - [ ] A request-supplied loopback flag cannot enable loopback transport.
  - [ ] A failed sync writes a SyncRecord with the error code and leaves learner state untouched.
- **Baseline:** [x] Implemented: `packages/db/src/share-channel-sync.ts` shipped.
- **Dependencies:** DISC-434, DISC-435; PLAT-951.
- **Notes:** The loopback rule is the SSRF boundary for channel sync; it mirrors the web-side host guard.
