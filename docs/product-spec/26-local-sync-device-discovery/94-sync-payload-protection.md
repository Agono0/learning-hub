# 26. Cloud sync: payload format and device-local protection as implemented

**Status:** reachable - `packages/core/src/share-channels/transport.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-transport-limits.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries document the envelope, backup, protection and roster code that ships today (`packages/core/src/sync-crypto.ts`, `packages/db/src/backup.ts`, `packages/db/src/sync.ts`, `packages/db/src/repos/sync-meta.ts`, `packages/db/src/share-channel-sync.ts`). Local sync entries elsewhere in this folder reuse these guarantees.

### DISC-353 E2EE sync envelope format

- **Parent / sub-features:** DISC-348; consumed by LSYN-003 (encryption on local transports).
- **What it does:** Every encrypted cloud sync or backup payload is a versioned JSON envelope: `encrypted: true`, `v: 1`, KDF and cipher identifiers, iteration count, base64 salt, IV and ciphertext, plus an export timestamp. The passphrase never leaves the device; the envelope is the only thing any provider or peer ever sees.
- **Rules and edge cases:**
  1. Key derivation is PBKDF2-HMAC-SHA256 with a default of 210,000 iterations and a fresh 16-byte CSPRNG salt on every encryption; the schema accepts iteration counts from 10,000 to 2,000,000 and rejects anything outside that range at the boundary.
  2. The cipher is AES-256-GCM with a fresh 12-byte CSPRNG IV and a 128-bit authentication tag, so a wrong passphrase or any tampering fails decryption instead of returning garbage.
  3. The envelope is runtime-neutral Web Crypto only (`crypto.subtle`, `crypto.getRandomValues`): Node 22+, browsers, Tauri WebView2 and Android WebView workers all run the same code with zero external crypto dependencies.
  4. Base64 helpers chunk at 0x8000 bytes and fall back to Node `Buffer` when `btoa` or `atob` is missing; a runtime with neither throws an explicit "Base64 encoder unavailable" error.
  5. Decryption validates the envelope with the zod schema before touching crypto; schema rejection and GCM tag failure produce distinct error paths, and the tag failure message tells the user the passphrase was wrong or the payload corrupted (verbatim string lives in code).
  6. An empty passphrase is rejected before derivation ("Encryption passphrase cannot be empty").
- **Data:** envelope fields as listed; stored only as the remote sync file body; no schema change.
- **API and events:** consumed by `executeCloudSync` (DISC-348) and backup export flows; emits no events.
- **UI:** Cloud Sync settings passphrase field; states: encryption off, on with passphrase set, on with passphrase missing (blocks sync per DISC-348 rule 3).
- **Repo placement:** `packages/core/src/sync-crypto.ts` (whole file, 180 lines); callers in `packages/db/src/cloud-sync.ts`.
- **Dependencies:** DISC-348; LSYN-003 for local-transport reuse.
- **Acceptance:**
  - [ ] Two encryptions of the same plaintext with the same passphrase produce different salt, IV and ciphertext.
  - [ ] An envelope with iterations below 10,000 or above 2,000,000 fails schema validation.
  - [ ] A single-bit ciphertext flip fails decryption with the wrong-passphrase-or-corrupted message.
  - [ ] The module imports no external crypto package.
  - [ ] A payload larger than one base64 chunk (over 32 KB) round-trips intact.
- **Test plan:** unit tests for round-trip, tamper detection, iteration bounds and chunk boundaries; worker-based test proving Web Worker execution.
- **Sources:** code as read at 37105ab (verified); iteration guidance per the file's OWASP citation (as documented in code comments).
- **Baseline:** [x] `packages/core/src/sync-crypto.ts`.
- **Arabic and RTL:** passphrase field accepts any Unicode; no direction-specific behavior.

### DISC-354 Backup envelope and restore ordering

- **Parent / sub-features:** DISC-348; related to LSYN-089 (vault restore before first sync).
- **What it does:** `backupAll` dumps every schema table present in the database into a versioned JSON envelope (`version`, `exportedAt`, `tables`). `restoreAll` validates the envelope at the boundary, then rebuilds the database in foreign-key-safe order so parents always land before children.
- **Rules and edge cases:**
  1. `BACKUP_VERSION` is 1; the zod gate rejects version 0, negative versions and any version newer than the running build, because a whole-database restore of unknown semantics would be destructive.
  2. Only tables present in the drizzle schema (`KNOWN_TABLES`) are exported or restored; `sqlite_%` internals and views never appear in either direction.
  3. Table order comes from `topologicalOrder`: FK dependencies are read from `PRAGMA foreign_key_list`, parents sort before children, ties break alphabetically, and a detected cycle emits the remainder alphabetically under `defer_foreign_keys` instead of failing.
  4. Cell values pass through `normalizeBackupValue` so types survive the JSON round trip (strings, numbers, booleans, null only, per the schema's union).
  5. Restore treats the backup file as untrusted input: schema validation happens before any table is touched.
- **Data:** envelope `BackupFile { version, exportedAt, tables }`; restore whitelist `KNOWN_TABLES` derived from `packages/db/src/schema.ts`; no schema change.
- **API and events:** called by `executeCloudSync` push (DISC-348) and by manual export; emits no events.
- **UI:** Backup and restore controls in settings; states: idle, exporting, validating, restoring, unsupported-version error.
- **Repo placement:** `packages/db/src/backup.ts` (`backupAll` line 170, `restoreAll` line 209, `topologicalOrder` line 144, `normalizeBackupValue` line 305).
- **Dependencies:** DISC-348, DISC-353, DISC-355.
- **Acceptance:**
  - [ ] A backup with `version` greater than `BACKUP_VERSION` is rejected with the "newer than this app" message.
  - [ ] Every row of every schema table appears in the export, byte-comparable after normalize.
  - [ ] A restore into an empty database satisfies all foreign keys without manual ordering.
  - [ ] A fabricated table name in the backup is ignored, not created.
  - [ ] A backup round-trip through export and restore preserves row counts per table.
- **Test plan:** unit tests for version gating, topological order with a synthetic cycle, and value normalization; integration test restoring a seeded fixture database.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/backup.ts`.
- **Arabic and RTL:** exported text keeps its original direction; no transformation on export or restore.

### DISC-355 Device-local data protection in sync payloads

- **Parent / sub-features:** DISC-354; implements the same guarantee LSYN-011 and LSYN-240 state for local sync.
- **What it does:** Some tables and columns never leave the device and are never overwritten by an incoming payload: sync credentials, the focus bridge, the online identity key pair, this browser's push subscriptions, and the AI endpoint settings including the API key and custom headers. A backup exports these as empty; a merge keeps the local values.
- **Rules and edge cases:**
  1. `DEVICE_LOCAL_TABLES` is exactly `sync_configs`, `focus_bridge`, `online_identity`, `push_subscriptions`; each is exported as empty and skipped on merge, with the reason documented per table in code comments (credentials, key pair, push endpoints).
  2. `online_identity` holds the ECDSA private key and its matching public key and mode, so the whole row stays on one device; splitting it would corrupt the pair.
  3. `push_subscriptions` are excluded in both directions: exporting leaks endpoint credentials, and importing a foreign row would route this user's reminders to an endpoint someone else chose.
  4. AI settings protection covers five columns (`ai_provider`, `ai_model`, `ai_base_url`, `ai_api_key`, `ai_headers`): an incoming `user_settings` row is overlaid with the local values, or with the defaults (provider `none`, everything else null) when no local row exists.
  5. The merge-time skip list (`SKIP_TABLES` in `sync.ts`) additionally excludes `schema_migrations` and `online_prefs` (a per-device singleton whose merge would duplicate rows).
  6. Any new credential-bearing table or column must join one of these lists in the same change that introduces it; this is a review gate, not a convention.
- **Data:** `DEVICE_LOCAL_TABLES`, `AI_ENDPOINT_COLUMNS`, `SKIP_TABLES` as named sets in code; no schema change.
- **API and events:** enforced inside `backupAll`, `mergeBackup` and the AI overlay helpers; no routes.
- **UI:** no direct surface; the Cloud Sync settings screen states that credentials and keys stay on the device.
- **Repo placement:** `packages/db/src/backup.ts` (lines 59, 73, 92, 97); `packages/db/src/sync.ts` (SKIP_TABLES near line 55).
- **Dependencies:** DISC-354; LSYN-011, LSYN-240.
- **Acceptance:**
  - [ ] An exported backup contains empty arrays for all four device-local tables.
  - [ ] A restore of a backup containing a fabricated `sync_configs` row leaves the local row untouched.
  - [ ] A merge over a payload with foreign AI settings keeps the local key, headers, provider, model and base URL.
  - [ ] `push_subscriptions` rows never appear in any export, even when populated locally.
  - [ ] Code review checklist flags any new table storing secrets without a device-local designation.
- **Test plan:** unit tests per protected table and per AI column; integration test merging a hostile fixture payload.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/backup.ts`, `packages/db/src/sync.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-356 Sync config storage, device roster and tombstones

- **Parent / sub-features:** DISC-348.
- **What it does:** The `sync-meta` repository owns three device-local stores: the `sync_configs` row (provider, config JSON, encryption flags, last sync timestamps), the `sync_devices` roster (one row per known device with per-direction last-sync columns), and `sync_tombstones` (deletion markers keyed by table and natural key). Settings reads can mask secrets; the roster powers the "your devices" list; tombstones let deletes propagate without a central server.
- **Rules and edge cases:**
  1. `SECRET_CONFIG_KEYS` is exactly `accessToken`, `refreshToken`, `token`, `password`, `clientSecret`; `getSyncConfig({ maskSecrets: true })` replaces those values so UI and logs never render them, while sync execution reads with `maskSecrets: false`.
  2. `SyncProviderKind` is closed: `none`, `dropbox`, `github`, `gdrive`, `webdav`; any other stored value is invalid.
  3. The config row is a singleton with id `default`; there is exactly one active cloud sync configuration per device.
  4. `upsertSyncDevice` registers a caller's client-side UUID and label, and `touchSyncDevice` records direction (`pull` or `push`) plus revision after each run, so the roster reflects reality even when a sync half-fails (DISC-348 rule 7).
  5. `recordDeletionTombstone` (alias `recordTombstone`) writes table name, record key and deletion time; `listTombstones` and `deleteTombstone` support propagation and eventual cleanup, with retention bounded per LSYN-119.
- **Data:** tables `sync_configs` (id, provider, config_json, encryption columns, last_synced_at, last_sync_revision, updated_at), `sync_devices` (device_id, name, platform, last_push_at, last_pull_at, last_revision, created_at), `sync_tombstones` (id, table_name, record_key, deleted_at); all created by existing migrations (037 or earlier); no schema change.
- **API and events:** read and written by the sync handler (DISC-348) and merge engine (DISC-357-class); no dedicated routes.
- **UI:** Cloud Sync settings (config), "your devices" list (roster); states: unconfigured, configured, secrets masked with `••••` placeholders.
- **Repo placement:** `packages/db/src/repos/sync-meta.ts` (`getSyncConfig` line 53, `saveSyncConfig` line 118, `upsertSyncDevice` line 186, `touchSyncDevice` line 205, `recordDeletionTombstone` line 261).
- **Dependencies:** DISC-348, DISC-355; LSYN-031, LSYN-119.
- **Acceptance:**
  - [ ] A masked read never returns a value for any key in `SECRET_CONFIG_KEYS`.
  - [ ] An execution read returns the real secrets.
  - [ ] Two devices syncing the same remote each appear once in the roster with their own directions and revisions.
  - [ ] A tombstone written on one device deletes the matching row on another after merge.
  - [ ] The masked form of the config round-trips through the settings form without destroying secrets (DISC-348 rule 2).
- **Test plan:** repository unit tests for masking, roster upsert and tombstone lifecycle; handler test proving masked reads on GET.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/repos/sync-meta.ts`.
- **Arabic and RTL:** device names display in the user's language; no direction-specific behavior.

### DISC-357 Share-channel subscription sync helper

- **Parent / sub-features:** DISC-000; sibling of LSYN-019 (serving shared channels to nearby devices).
- **What it does:** `syncSubscriptionOverHttp` is the one code path that refreshes a shared-channel subscription from its recorded host, shared verbatim by the headless server routes, the MCP tools and the CLI so all three hosts behave identically. Every run, success or failure, appends a `SyncRecord` to the channel sync log.
- **Rules and edge cases:**
  1. A subscription with no recorded host fails with error code `network` and the message "no host recorded for this channel; pass hostBaseUrl when subscribing or syncing"; this is a recorded failure, not a throw.
  2. Transport errors map to their `TransportError` code; non-transport exceptions map to `network` with the exception message.
  3. A null manifest (host unreachable-but-answered, or no newer version) records outcome `already-current` with unchanged versions.
  4. The subscription's dashboard view fields (title, author handle, content type, visibility, seen version) refresh from the fetched manifest before the merge runs, so the UI stays honest even when the merge that follows fails.
  5. The merge itself runs through the core `SyncCoordinator` with an in-memory transport, preserving learner state per the channel merge contract.
  6. `allowHttpLoopback` is the only transport option and defaults off (https only); callers must derive it from an explicit local setting, never from request input.
  7. `syncAllSubscriptions` iterates sequentially and reports `checked`, `updated`, `alreadyCurrent` and `failed` counts alongside every record.
- **Data:** `SyncRecord { channelId, at, fromVersion, toVersion, outcome, errorCode, errorMessage }` appended per run; outcomes `updated`, `already-current`, `failed`; no schema change.
- **API and events:** server route `apps/server/src/routes/share-channels.ts` (lines 415, 431), MCP tools `apps/mcp/src/tools/share-channels.ts` (lines 316, 331), CLI share commands under `apps/cli/src/commands/`; no events emitted.
- **UI:** channel dashboard sync status per subscription; states: up to date, updated, failed with code, never synced.
- **Repo placement:** `packages/db/src/share-channel-sync.ts` (whole file, 154 lines); core transport `packages/core/src/share-channels/transport.ts`.
- **Dependencies:** LSYN-019; DISC-348 for the shared FetchLike type.
- **Acceptance:**
  - [ ] Every code path through the helper appends exactly one `SyncRecord`.
  - [ ] Server, MCP and CLI runs of the same subscription produce equivalent records.
  - [ ] `allowHttpLoopback` cannot be enabled by anything in a request body.
  - [ ] A failed merge still leaves the dashboard view fields refreshed from the manifest.
  - [ ] Batch sync counts equal the per-record outcomes.
- **Test plan:** unit tests per outcome with an in-memory store and scripted transport; integration test through the server route.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/share-channel-sync.ts`.
- **Arabic and RTL:** channel titles render in their own direction; no transformation on sync.
