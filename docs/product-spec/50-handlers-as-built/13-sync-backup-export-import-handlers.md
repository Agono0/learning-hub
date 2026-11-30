# 50.13 Sync, backup, export and import handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/{sync,backup,export,import}/route.ts`, `packages/db/src/repos/sync-meta.ts`, `packages/db/src/cloud-sync.ts`, `packages/db/src/backup.ts` and `packages/db/src/sync.ts`. Inventory entries exist for `/api/sync` (`26-local-sync-device-discovery/224-api-handlers-s.md`), `/api/backup` (`232-misc-subroutes.md`) and `/api/export` (`218-api-handlers-g.md`); these entries add the behavior those do not state. `/api/import` has no inventory entry (checked 215 to 232). Nothing here was run; every rule was read in code.

### SYC-101 Sync configuration: masked reads and secret-preserving writes

- **Parent / sub-features:** SYC (sync, backup, export and import handlers). Children: SYC-102..106.
- **What it does:** `GET /api/sync` returns the device-local cloud sync configuration with secrets masked plus the device roster. `PUT /api/sync` saves configuration changes without ever clobbering a stored secret with a blank or masked echo.
- **Rules and edge cases:**
  1. Config lives in the device-local `sync_configs` row with id `default`; it never leaves the device in backups (SYC-103).
  2. Masking (`getSyncConfig({ maskSecrets: true })`): keys in `SECRET_CONFIG_KEYS` (accessToken, refreshToken, token, password, clientSecret) with a value become `••••` when 8 characters or fewer, else `first4••••last3`, and a `has_<key>: 'true'` marker is added. Non-secret keys pass through.
  3. `GET` accepts `?deviceId=` and returns `devices` from `listSyncDevices(thisDeviceId)` alongside the config.
  4. `PUT` validates `{ provider?, config?, encryptionEnabled?, passphrase? }`: provider is one of none, dropbox, github, gdrive, webdav; config keys up to 64 chars, values up to 4096; passphrase up to 512 or null.
  5. On save (`saveSyncConfig`), keys starting with `has_` are ignored, and a secret key whose incoming value is empty or contains `••••` keeps the stored secret. Every other key overwrites. The response is the masked config again.
  6. A missing row reads back as provider `none` with empty config; the app is unsigned-out by default.
- **Data:** reads and writes `sync_configs`; reads the sync device roster.
- **API and events:** `GET /api/sync?deviceId=` and `PUT /api/sync`. No events.
- **UI:** the backup page saves config (`apps/web/app/backup/page.tsx` lines 241, 266); the app shell reads sync state at `apps/web/src/components/AppShell.tsx` line 82.
- **Repo placement:** `apps/web/src/server/handlers/sync/route.ts` GET and PUT; `getSyncConfig`, `saveSyncConfig`, `SECRET_CONFIG_KEYS` in `packages/db/src/repos/sync-meta.ts` lines 9, 53, 118.
- **Dependencies:** SYC-102 (the executor reads the same record); SYC-103 (backups empty this table).
- **Acceptance:**
  - [ ] GET never returns a raw secret value.
  - [ ] PUT with `accessToken: ''` keeps the stored token.
  - [ ] PUT with `has_token: 'true'` in config does not create a `has_token` key.
- **Test plan:** repo tests for the masking lengths and the keep-secret rules; a handler test for the PUT validation bounds.
- **Sources:** `sync/route.ts` (read); `sync-meta.ts` lines 1 to 140 (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### SYC-102 Cloud sync execution: test, pull, push and sync

- **Parent / sub-features:** SYC. Parent SYC-101.
- **What it does:** `POST /api/sync` runs one cloud sync action against the configured provider (or an unsaved override during test) and returns the fresh masked config and device roster.
- **Rules and edge cases:**
  1. `action` is test, pull, push or sync. Provider `none` fails with "Select a Cloud Sync provider ... first".
  2. All outbound HTTP goes through `networkFetch` from `@learning-hub/ai-adapters`, injected as `fetchFn`, so the web app and the Tauri Web Worker share the code path.
  3. Override merging mirrors the save rules: empty or `••••` values never replace stored secrets, `has_` keys drop out, and an override passphrase containing `••••` falls back to the stored one. Test with an override exercises unsaved edits.
  4. Encryption enabled without a passphrase fails before any network call.
  5. `test` only pulls: it reports whether remote content exists (`pulled`), never pushes and never touches the merge.
  6. `pull` and `sync` fetch the remote snapshot, reject non-JSON content, decrypt when the envelope is an `EncryptedSyncEnvelope` (passphrase required), then run the non-destructive `mergeBackup` (SYC-104). `push` and `sync` upload a fresh `backupAll` snapshot that FILTERS OUT the page-workspace projection tables (`page_workspaces`, `workspace_pages`, `workspace_page_bodies`, `workspace_page_aliases`, `workspace_page_links`, `workspace_blocks`, `page_snapshots`, `history_restores`, `databases`, `db_properties`, per the in-code list) because pages are a local-only projection until a page-aware sync protocol exists. Local backups keep those tables.
  7. The device roster updates only for pull/push/sync with a `device` in the body: `upsertSyncDevice` before work and `touchSyncDevice` after a successful pull with the latest revision. `deviceId` is a client-side localStorage UUID, 8 to 64 chars, never DB-derived.
  8. Error mapping is by message regex: client or config problems (requires, passphrase, Select a Cloud Sync, format, URL must, Decryption, not valid JSON, No cloud sync) answer 400; everything else answers 502. The message text is returned to the caller.
- **Data:** reads `sync_configs`; writes the device roster and `lastSyncedAt` / `lastSyncRevision`; pull merges into every synced table.
- **API and events:** `POST /api/sync` with `{ action, override?, device? }`. Response spreads the execution result plus `sync` and `devices`. No events.
- **UI:** the backup page runs actions (`apps/web/app/backup/page.tsx` line 273); the app shell triggers sync at `AppShell.tsx` line 88.
- **Repo placement:** `apps/web/src/server/handlers/sync/route.ts` POST; `executeCloudSync` in `packages/db/src/cloud-sync.ts` line 592; merge in `packages/db/src/sync.ts` line 554.
- **Dependencies:** SYC-101; SYC-103 (backupAll snapshot); SYC-104 (merge semantics).
- **Acceptance:**
  - [ ] Test with an unsaved override does not write the config row.
  - [ ] Pull with a non-JSON remote answers 400.
  - [ ] Push excludes the page projection tables; a local backup includes them.
  - [ ] A provider outage answers 502, not 400.
- **Test plan:** handler tests with a stubbed `fetchFn` per action; `apps/web/tests/share-channels-sync.test.ts` touches sync adjacent behavior.
- **Sources:** `sync/route.ts` (read); `cloud-sync.ts` lines 560 to 700 (read).
- **Baseline:** [x] works as described; the regex-based error classification is heuristic and flagged.
- **Arabic and RTL:** no direction-specific behavior.

### SYC-103 Backup download: the whole database, sanitized

- **Parent / sub-features:** SYC. Parent SYC-101.
- **What it does:** `GET /api/backup` downloads the whole database as one JSON envelope, with device-local secrets stripped.
- **Rules and edge cases:**
  1. Tables dump in topological foreign-key order (`topologicalOrder` over present tables); an FK cycle emits the rest alphabetically and relies on `defer_foreign_keys` at restore time.
  2. `DEVICE_LOCAL_TABLES` (sync credentials and keys, per the repo header) are present in the envelope but ALWAYS emptied, so credentials never leave the device through a backup.
  3. `user_settings` rows export with `ai_api_key` and `ai_headers` forced to null.
  4. The response is an attachment named `learning-hub-backup-<date>.json` with `cache-control: no-store`.
  5. The envelope is `{ version, exportedAt, tables }`; `exportedAt` is informational and treated as untrusted metadata on restore.
- **Data:** reads every schema table.
- **API and events:** `GET /api/backup`. No events.
- **UI:** the backup page downloads at `apps/web/app/backup/page.tsx` line 462.
- **Repo placement:** `apps/web/src/server/handlers/backup/route.ts` GET; `backupAll` in `packages/db/src/backup.ts` line 170.
- **Dependencies:** SYC-104 (the restore side); ADR 0002 (versioned migrations make old envelopes restorable).
- **Acceptance:**
  - [ ] `sync_configs` in the envelope is an empty array even when configured.
  - [ ] `user_settings.ai_api_key` is null in the download.
- **Test plan:** `apps/web/tests/backup-api.test.ts` covers the route; add an assertion on the emptied device-local tables.
- **Sources:** `backup/route.ts` (read); `packages/db/src/backup.ts` lines 150 to 200 (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### SYC-104 Restore: destructive replace, non-destructive merge and inspect

- **Parent / sub-features:** SYC. Parent SYC-103.
- **What it does:** `POST /api/backup` restores an uploaded envelope. Default `mode=replace` wipes and reinserts; `mode=merge` unions histories and resolves conflicts; `action=inspect` returns counts only.
- **Rules and edge cases:**
  1. The body cap is 64 MiB. A `content-length` header above the cap is refused at 413 immediately; `readBoundedJson` enforces the same cap while streaming when the header is missing or wrong. The limit is a factory parameter (`createBackupPost`) only so tests can use a small one.
  2. The body may wrap the payload as `{ envelope, passphrase }`; the envelope is unwrapped and a string passphrase is used for decryption.
  3. An `EncryptedSyncEnvelope` payload decrypts with the body passphrase or, failing that, the stored sync passphrase. Neither present is 400 "Backup file is encrypted , enter its passphrase to restore"; a decryption failure is 400 with its message.
  4. `action=inspect` runs `inspectBackup`: zod-validates the envelope without echoing untrusted values in errors, rejects unknown tables, and returns per-table incoming and local row counts, `omittedLocalTables`, `unavailableTables` and a sliced `exportedAt`. It never simulates either restore mode. Inspect responses are `no-store`.
  5. `mode=merge` runs `mergeBackup` (`packages/db/src/sync.ts` line 554): one transaction with `defer_foreign_keys`, tombstones union-merged first (newer `deleted_at` wins), append-only histories unioned, mutable rows resolved LWW, colliding offline ids remapped across FK chains, then FSRS-6 state replayed on cards that gained revlog entries.
  6. Default `mode=replace` runs `restoreAll`: zod-validates, truncates every schema table and reinserts the backup rows with their explicit ids inside one transaction. Tables missing from the backup end up EMPTY: this is a whole-database restore, not a partial one.
  7. Responses: inspect `{ ok, inspection }`; merge `{ ok, mode: 'merge', ...MergeResult }`; replace `{ ok, mode: 'replace', tables, rows }`.
- **Data:** replace rewrites every table; merge writes per conflict rules.
- **API and events:** `POST /api/backup?mode=&action=`. No events.
- **UI:** the backup page posts replace or merge at `apps/web/app/backup/page.tsx` line 337.
- **Repo placement:** `apps/web/src/server/handlers/backup/route.ts` (with `bounded-json.ts` beside it); `restoreAll`, `inspectBackup` in `packages/db/src/backup.ts` lines 214, 266; `mergeBackup` in `packages/db/src/sync.ts` line 554.
- **Dependencies:** SYC-103; SYC-102 (sync pull uses the same merge).
- **Acceptance:**
  - [ ] A 65 MiB body answers 413 whether or not the header lies.
  - [ ] An envelope with an unknown table is rejected before any write.
  - [ ] Replace with a backup that lacks a table empties that table.
  - [ ] Merge never deletes local rows that the backup simply omits.
- **Test plan:** `apps/web/tests/backup-api.test.ts`, `backup-body-limit.test.ts`, `backup-inspection-api.test.ts` and `backup-inspection-state.test.ts` cover the caps and inspect; add a merge test for the omitted-table rule.
- **Sources:** the header files (read); test files by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### SYC-105 Deck export: Anki text or full-fidelity JSON

- **Parent / sub-features:** SYC. Parent SYC-101.
- **What it does:** `GET /api/export?deckId=&format=txt|json` downloads one deck for use elsewhere.
- **Rules and edge cases:**
  1. `deckId` must coerce to a positive integer and `format` defaults to `txt`; failures answer 400 `invalid query` with the zod issues mapped to `{ path, message }`.
  2. A missing deck is 404 `deck not found`.
  3. Cards export ordered by id ascending, projecting only `type`, `content` and `tags`; scheduling state does not leave the app in either format.
  4. `txt` is Anki-importable tab-separated text with cloze syntax restored (`formatAnkiTxt`); `json` is the app's own deck schema (`exportDeckToJSON`), pretty printed with two spaces.
  5. The download filename is `<deck name>.anki.txt` or `<deck name>.deck.json` after `safeFileName`: non `[\w -]` characters stripped, whitespace collapsed to dashes, capped at 60 chars, empty becomes `deck`. Arabic deck names lose every Arabic character and usually fall back to `deck` (flagged as an owner note).
  6. Both responses are `no-store` attachments.
- **Data:** reads `decks` and `cards`.
- **API and events:** `GET /api/export?deckId=&format=`. No events.
- **UI:** the backup page exports per deck at `apps/web/app/backup/page.tsx` lines 941 and 950.
- **Repo placement:** `apps/web/src/server/handlers/export/route.ts`; `formatAnkiTxt`, `exportDeckToJSON` in `packages/core/src`.
- **Dependencies:** SYC-106 (the json format reimports here).
- **Acceptance:**
  - [ ] `format=yaml` answers 400 with issues.
  - [ ] A deck named only in Arabic downloads as `deck.anki.txt` (current behavior, flagged).
  - [ ] Card order in the file is id ascending.
- **Test plan:** `apps/web/tests/import-export-api.test.ts` covers the round trip; add a filename test for the Arabic fallback.
- **Sources:** `export/route.ts` (read); test file by name (read).
- **Baseline:** [x] works as described; the ASCII-only filename rule is deliberate (header safety) with the Arabic side effect noted.
- **Arabic and RTL:** card content exports unchanged; only the download filename is ASCII constrained (rule 5).

### SYC-106 Deck import: Anki apkg, Anki text or hub JSON, always a new deck

- **Parent / sub-features:** SYC. Parent SYC-105.
- **What it does:** `POST /api/import` creates a NEW deck plus its cards from an Anki export or the app's JSON, skipping and counting invalid cards.
- **Rules and edge cases:**
  1. Body `{ kind: 'apkg'|'txt'|'json', payload, deckName? }`. The JSON body cap is 50 MiB of base64 plus 64 KiB; txt and json payloads cap at 10 MiB (413 over either).
  2. apkg payloads must match `^[A-Za-z0-9+/]+={0,2}$` after trimming and decode to non-empty bytes, else 400. The parser loads lazily (`await import('@learning-hub/core/anki')`) because that module statically imports better-sqlite3; parse failures are 400 with the parser's message.
  3. `txt` goes through `parseAnkiTxt` (TSV with `#separator` and `#html` headers); `json` through `parseHubDeckJson`, whose failures are 400 `invalid deck JSON` or the parser message.
  4. Every parsed card re-validates through `validateCardContent`; failures increment `rejectedCards` and are skipped, never half-inserted. `skippedModels` from the Anki parser (unsupported note types) pass through to the response.
  5. The deck name is `deckName` (trimmed, 1..200) or the parsed name, made unique by appending `(import 2)`, `(import 3)` and so on. The created deck gets emoji 📥 and a description `Imported (<kind>) on <date>`.
  6. Deck and cards insert in ONE transaction; cards insert in chunks of 50 to stay far below SQLite's bound-parameter limit. All imported cards share one `due` of now and `source` of `anki-import` or `json-import`.
  7. The response is 201 `{ ok, deckId, deckName, imported, rejectedCards, skippedModels }`.
- **Data:** writes `decks` and `cards`.
- **API and events:** `POST /api/import`. No events.
- **UI:** the backup page imports at `apps/web/app/backup/page.tsx` line 319; the onboarding wizard offers import at `apps/web/src/components/OnboardingWizard.tsx` line 175.
- **Repo placement:** `apps/web/src/server/handlers/import/route.ts`; `parseAnkiTxt`, `parseHubDeckJson` in `packages/core/src`; `parseApkg` in `@learning-hub/core/anki`.
- **Dependencies:** SYC-105 (the json format); CDK-102 (shared validator).
- **Acceptance:**
  - [ ] A 51 MiB base64 apkg answers 413.
  - [ ] A payload of `!!!` answers 400 before decoding.
  - [ ] Importing "Biology" twice creates "Biology (import 2)".
  - [ ] A batch with 3 invalid cards imports the rest and reports `rejectedCards: 3`.
- **Test plan:** `apps/web/tests/import-export-api.test.ts` and `import-summary.test.ts` cover the happy paths; add tests for the name collision walk and the chunk boundary at 50.
- **Sources:** `import/route.ts` (read); test files by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** deck names and card content pass through unchanged; Anki text with Arabic fields imports as-is.
