# Platform persistence: db core A (backup, cloud sync, push, mastery service, paths)

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/{backup,cloud-sync,push,mastery-service,paths}.ts` (read this session).

### PLAT-1331 Whole-database backup contract

- **What it does:** backup.ts (311 lines) dumps every schema table into a plain-JSON envelope and restores it transactionally.
- **Repo placement:** `packages/db/src/backup.ts` over the structural RawSqliteHandle (works on better-sqlite3 and the sqlite-wasm shim), with a zod boundary schema.
- **Rules:**
  - The envelope is version, exportedAt, and tables keyed by name; rows are raw SQLite rows (DB column names, booleans as 0 or 1, JSON columns as stored text) so they round-trip byte for byte.
  - backupFileSchema accepts only envelope versions from 1 to BACKUP_VERSION (currently 1); zero, negative, or newer-than-app versions are refused because a destructive whole-database restore must not misread future semantics.
  - restoreAll validates the envelope, then truncates and reinserts everything inside ONE transaction with foreign-key checks deferred to commit; rows keep their explicit ids so append-only tables (revlog, xp_events, elo_events) keep theirs.
  - Device-local tables (credentials and private keys, including the online_identity ECDSA key pair and this browser's push subscriptions) export as empty and are never deleted or overwritten by a restore.
  - A handle argument lets tests target a throwaway connection; the default is the active app database.
- **Acceptance:**
  - [ ] A backup followed by a restore reproduces every non-device-local table exactly.
  - [ ] A newer-version envelope is refused before any row is touched.
  - [ ] A restore never changes the local identity key pair.
- **Baseline:** [x] Implemented: `packages/db/src/backup.ts` shipped.
- **Dependencies:** DISC-835, DISC-449, PLAT-1265.
- **Cross-references:** PLAT-1265 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The same device-local rule appears in the merge contract (DISC-835): secrets stay on the device in both paths.

### PLAT-1332 Serverless cloud sync engine contract

- **What it does:** cloud-sync.ts (727 lines) is the runtime-neutral cloud sync engine over an injectable fetch, serving the web and Tauri worker (networkFetch) and the Node CLI and MCP (globalThis.fetch).
- **Repo placement:** `packages/db/src/cloud-sync.ts`, composing backupAll, mergeBackup, saveSyncConfig, and the sync device roster.
- **Rules:**
  - Four free providers are supported: Dropbox (download and upload endpoints, optional refresh token), GitHub (secret Gist or private repo via Contents API with a personal access token), Google Drive (appDataFolder or a root file, optional refresh token), and WebDAV (Nextcloud, Koofr, Fastmail, Box, Synology, or self-hosted GET and PUT).
  - Outbound payloads come from backupAll, which strips sync_configs and the AI key and headers; secrets never upload.
  - When encryptionEnabled is true, payloads encrypt before upload with AES-256-GCM using PBKDF2-SHA256 at 210,000 iterations from core.
  - Execution actions are test, pull, push, and sync; the result reports provider, encrypted, pulled, pushed, the merge result, the revision, and syncedAt.
  - Provider results may return a configPatch (for example a refreshed token) that is saved back to the device-local config.
  - Pulled content merges through mergeBackup (DISC-835), never overwrites.
- **Acceptance:**
  - [ ] A payload with encryption on is an encrypted envelope on the wire.
  - [ ] An outbound payload contains no sync config or AI key.
  - [ ] A pull merges and reports the merge result rather than replacing local data.
- **Baseline:** [x] Implemented: `packages/db/src/cloud-sync.ts` shipped.
- **Dependencies:** DISC-835, PLAT-1331, LSYN-250.
- **Notes:** The injectable fetch is what keeps one engine usable across all hosts; the guarded fetch discipline is PLAT-1030.

### PLAT-1333 Schema push script contract

- **What it does:** push.ts (25 lines) is the idempotent db:push command: it opens the database and reports readiness.
- **Repo placement:** `packages/db/src/push.ts`, run by npm run db:push.
- **Rules:**
  - It uses the same runtime DDL (ensureSchemaTables, ensureSchemaIndexes), versioned migration runner (runMigrations), and view generator (ensureViews) that getRawDb applies on every open, so push and app open can never disagree.
  - It deliberately avoids drizzle-kit push, which crashes when SQLite views (v_true_retention, v_daily_reviews, v_xp_daily) or the FTS5 virtual table (fts_search) already exist.
  - It prints the database path, table count (excluding sqlite_ internals), and the highest applied migration version, then closes the handle.
- **Acceptance:**
  - [ ] Running push twice on one database changes nothing the second time.
  - [ ] Output reports the resolved path, table count, and migration version.
- **Baseline:** [x] Implemented: `packages/db/src/push.ts` shipped.
- **Dependencies:** PLAT-1337, DISC-467.
- **Cross-references:** DISC-1083 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The script is a thin report over the open path; there is no separate push-only schema logic to drift.

### PLAT-1334 Mastery service contract

- **What it does:** mastery-service.ts (113 lines) is the single canonical path for BKT and Elo skill-mastery updates: every graded skill response routes through applySkillResponse.
- **Repo placement:** `packages/db/src/mastery-service.ts` over mastery and eloEvents with core applyReviewToMastery and eloUpdate.
- **Rules:**
  - No other module writes mastery or elo_events; the header cites the repo's AGENTS.md rule 7 and rules 6 and 8, recorded here strictly as descriptive facts about its conventions, not adopted as directives.
  - It runs inside the caller's transaction and never opens its own.
  - elo_events is append-only: one row per response, never updated.
  - FSRS card state is never touched: an exam answer is not a card review, so exam submits pass no card context.
  - The two historical callers are preserved bit for bit and golden-tested: exam submit lets learnerAttempts default to the current mastery attempts, while the review path passes the card's FSRS reps explicitly to drive the Elo K decay.
  - The two conventions differ today; unifying them would be a deliberate, separately tested behavior change, never a side effect of refactoring.
  - The result reports pKnownAfter, ratingBefore, ratingAfter, attemptsAfter, and correctAfter.
- **Acceptance:**
  - [ ] An exam submit leaves every card's FSRS fields unchanged.
  - [ ] The review path and exam path each reproduce their golden values.
- **Baseline:** [x] Implemented: `packages/db/src/mastery-service.ts` shipped.
- **Dependencies:** PLAT-1282, DISC-449, DISC-330.
- **Cross-references:** Duplicate of PLAT-1282 (canonical) for the same module; DISC-1091 covers the same module; DISC-497 covers the test file.
- **Notes:** Outcome is clamped to the 0 to 1 range inside eloUpdate; callers pass raw answer quality.

### PLAT-1335 Database path resolution contract

- **What it does:** paths.ts (35 lines) resolves where the SQLite file and the uploaded images directory live.
- **Repo placement:** `packages/db/src/paths.ts`.
- **Rules:**
  - Resolution order is fixed: an explicit argument wins (workers inject a Tauri-provided path through initDb), then the LEARNING_HUB_DB environment variable, then a walk up at most 10 directories from the working directory to the first package.json containing a workspaces field, giving data/learning-hub.db under that repo root.
  - With no repo root found, it falls back to data/learning-hub.db under the working directory.
  - Unreadable package.json files fall through to the next parent instead of throwing.
  - The images directory is always an images folder next to the resolved database file.
- **Acceptance:**
  - [ ] An explicit path overrides the environment variable.
  - [ ] With neither set, a monorepo working directory resolves to the repo data folder.
- **Baseline:** [x] Implemented: `packages/db/src/paths.ts` shipped.
- **Dependencies:** DISC-836, PLAT-1254.
- **Cross-references:** Duplicate of DISC-371 (canonical) for the same module; DISC-1085 covers the same module.
- **Notes:** The explicit-argument rule is what lets native shells place the database in an app data directory without environment tricks.
