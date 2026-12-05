# 26. Cloud sync: provider adapters as implemented

**Status:** reachable - `apps/web/app/api/sync/route.ts` exists and the import graph reaches it; `packages/db/tests/cloud-sync-no-credentials.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries document the cloud sync engine that ships today in `packages/db/src/cloud-sync.ts`, so the local sync work in this folder integrates with it instead of inventing a parallel design. Every baseline below was read in code.

### DISC-348 Cloud sync orchestrator actions

- **Parent / sub-features:** DISC-000; used by DISC-341 (offline LAN reconciliation) and LSYN-056.
- **What it does:** `executeCloudSync` is the single entry point for cloud sync. It takes an action (`test`, `pull`, `push` or `sync`), resolves the effective provider and config from the stored row plus caller overrides, optionally registers the calling device in the roster, pulls and merges a remote snapshot, pushes a fresh snapshot, and persists the resulting revision. Users see this as the Cloud Sync settings screen's test, download, upload and sync-now buttons.
- **Rules and edge cases:**
  1. A stored provider of `none` aborts with the fixed message "Select a Cloud Sync provider (Dropbox, GitHub, Google Drive, or WebDAV) first"; no silent default provider exists.
  2. Override configs merge over the stored config per key, skipping keys that start with `has_` and values that are empty or contain the masking marker `••••`, so testing unsaved edits in the settings form never writes placeholder text into the effective config.
  3. The effective passphrase follows the same masking rule: an override containing `••••` falls back to the stored passphrase; with encryption enabled and no passphrase, the call fails before any network traffic.
  4. The `test` action performs a provider pull only and returns `pulled`, the remote `revision` and no merge result; it never writes to the database or the remote file.
  5. On pull, a non-empty remote payload must parse as JSON; an encrypted envelope (DISC-353) decrypts before `mergeBackup` runs, and a wrong passphrase aborts with a dedicated message instead of a generic parse error.
  6. On push, the snapshot comes from `backupAll` (DISC-354) and encrypts when enabled, so the remote file never contains device-local tables (DISC-355).
  7. Every pull or push that touches a registered device calls `touchSyncDevice` with the direction and revision, keeping the roster's per-device last-push and last-pull columns truthful (DISC-356).
- **Data:** reads and writes `sync_configs` (provider, config_json, encryption flags, `last_synced_at`, `last_sync_revision`) and `sync_devices`; no schema change.
- **API and events:** web route `POST /api/sync` (shim `apps/web/app/api/sync/route.ts`, handler `apps/web/src/server/handlers/sync/route.ts`) with zod-validated body `action: 'test' | 'pull' | 'push' | 'sync'`; emits no domain events.
- **UI:** Cloud Sync settings section; states: no provider chosen, testing, pulling, pushing, encrypted-but-no-passphrase error, invalid-remote-JSON error.
- **Repo placement:** `packages/db/src/cloud-sync.ts` (`executeCloudSync`, line 592); handler `apps/web/src/server/handlers/sync/route.ts`; settings page under `apps/web/app/` (settings area).
- **Dependencies:** DISC-353, DISC-354, DISC-355, DISC-356; LSYN-008 for merge semantics.
- **Acceptance:**
  - [ ] Calling with provider `none` fails before any network request is made.
  - [ ] An override config containing `••••` values leaves the stored secret in effect.
  - [ ] `test` leaves both the database and the remote file untouched.
  - [ ] A wrong passphrase on an encrypted remote aborts the pull with the passphrase message, not a JSON error.
  - [ ] After a successful sync, `lastSyncedAt`, `lastSyncRevision` and the device roster row all reflect the run.
- **Test plan:** unit tests per action with an injected `FetchLike`; handler tests for the four body variants; manual script against a throwaway Dropbox app folder.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/cloud-sync.ts`.
- **Arabic and RTL:** settings screen strings localize; no direction-specific behavior.

### DISC-349 Dropbox cloud sync adapter

- **Parent / sub-features:** DISC-348.
- **What it does:** The Dropbox adapter stores the sync file at a user-configurable path (default `/learning-hub-sync.json`) using Dropbox's content endpoints. It supports long-lived access via an app key plus refresh token, falling back to a plain access token, and tracks the file revision (`rev`) so the settings screen can show when the remote copy last changed.
- **Rules and edge cases:**
  1. Token resolution prefers `refreshToken` plus `appKey`: it POSTs `grant_type=refresh_token` to `https://api.dropboxapi.com/oauth2/token`, including `client_secret` only when configured; a failed or tokenless refresh throws with the HTTP status and body.
  2. With no refresh credentials, a configured `accessToken` is used as-is; with neither, the adapter throws "Dropbox requires an Access Token (or App Key + Refresh Token)" before any file request.
  3. The sync path normalizes to a leading slash; an empty or missing path falls back to `/learning-hub-sync.json`.
  4. Pull treats HTTP 409 containing `not_found` as "no remote snapshot yet" (content null, revision null); any other non-OK status throws with status and body.
  5. The pull revision comes from the `dropbox-api-result` response header's `rev` field; a missing or unparseable header yields a null revision rather than a failure.
  6. Push uploads with `mode: 'overwrite'` and `mute: true`, so concurrent devices do not create conflict copies; last writer wins the remote file (merge safety lives in DISC-357-class union merge, not in the provider).
- **Data:** config keys `accessToken`, `refreshToken`, `appKey`, `clientSecret`, `path` inside `sync_configs.config_json`; secrets masked per DISC-356; no schema change.
- **API and events:** none beyond the orchestrator; outbound calls to `api.dropboxapi.com` and `content.dropboxapi.com`.
- **UI:** provider picker entry "Dropbox" with fields for app key, refresh token or access token, and file path; error states surface the adapter's status-tagged messages.
- **Repo placement:** `packages/db/src/cloud-sync.ts` (`resolveDropboxToken` line 90, `normalizeDropboxPath` line 117, `dropboxPull` line 122, `dropboxPush` line 157).
- **Dependencies:** DISC-348, DISC-356.
- **Acceptance:**
  - [ ] A refresh-token config performs exactly one token POST before the first file call.
  - [ ] A 409 `not_found` pull reports "no snapshot" instead of an error.
  - [ ] The default path is used when the path field is blank.
  - [ ] Push overwrites in place and never creates numbered conflict copies.
  - [ ] The returned revision matches the `rev` in the upload response.
- **Test plan:** unit tests with scripted `FetchLike` responses for token refresh, 409, and upload; manual script against a real app folder in a throwaway Dropbox account.
- **Sources:** code as read at 37105ab (verified); Dropbox API behavior unverified against the live service.
- **Baseline:** [x] `packages/db/src/cloud-sync.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-350 GitHub cloud sync adapter

- **Parent / sub-features:** DISC-348.
- **What it does:** The GitHub adapter stores the sync file either as a secret gist (default) or as a file in a private repository, using a Personal Access Token. Gist mode can find the user's existing sync gist when no gist id is configured; repo mode addresses a file by owner, name, path and branch.
- **Rules and edge cases:**
  1. A missing token throws "GitHub sync requires a Personal Access Token" before any API call.
  2. `target` is `gist` unless exactly `repo`; the filename defaults to `learning-hub-sync.json`.
  3. Gist pull without a configured `gistId` first calls `https://api.github.com/user`; an auth failure there throws, and a missing gist yields an empty pull rather than an error.
  4. Gist pull treats 404 as empty pull; when the named file is absent the adapter falls back to the gist's first file, and when the file object is truncated it follows `raw_url`; revision is the gist's `updated_at`.
  5. Repo mode requires `repo` in `owner/name` form and throws otherwise; path defaults to the filename with leading slashes stripped, branch defaults to `main`, and each path segment is URI-encoded separately.
  6. Repo pull treats 404 as empty pull, decodes base64 `content` when present, else follows `download_url`; revision is the file `sha`.
- **Data:** config keys `token`, `target`, `gistId`, `repo`, `path`, `branch`, `filename` inside `sync_configs.config_json`; `token` masked per DISC-356; no schema change.
- **API and events:** none beyond the orchestrator; outbound calls to `api.github.com`.
- **UI:** provider picker entry "GitHub" with target toggle (secret gist or private repo), token field and target-specific fields; 404-driven empty states read as "no remote snapshot yet".
- **Repo placement:** `packages/db/src/cloud-sync.ts` (`githubHeaders` line 186, `githubPull` line 194, `githubPush` line 272).
- **Dependencies:** DISC-348, DISC-356.
- **Acceptance:**
  - [ ] Repo mode rejects a repo value without a slash before any network call.
  - [ ] Gist and repo 404 pulls both report "no snapshot" without throwing.
  - [ ] A truncated gist file is fetched complete via its raw URL.
  - [ ] Repo paths with spaces or unicode round-trip through per-segment encoding.
  - [ ] Push updates the same gist or repo file instead of creating a new one.
- **Test plan:** unit tests with scripted responses for both targets, including truncation and 404 paths; manual script against a throwaway secret gist.
- **Sources:** code as read at 37105ab (verified); GitHub API behavior unverified against the live service.
- **Baseline:** [x] `packages/db/src/cloud-sync.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-351 Google Drive cloud sync adapter

- **Parent / sub-features:** DISC-348.
- **What it does:** The Google Drive adapter stores the sync file either in the hidden `appDataFolder` (default, invisible to the user's Drive UI) or in root Drive, resolving the file by id or by name search. It supports OAuth refresh tokens and plain access tokens, and uses the file's `modifiedTime` as the revision.
- **Rules and edge cases:**
  1. Token resolution mirrors DISC-349: `refreshToken` plus `clientId` (with optional `clientSecret`) POSTs to `https://oauth2.googleapis.com/token`; otherwise a configured `accessToken`; otherwise a thrown error naming both options.
  2. A configured `fileId` is checked directly with `fields=id,modifiedTime,trashed`; a trashed file is treated as absent and falls through to name search.
  3. Name search runs in space `appDataFolder` unless `space` is exactly `drive`, with query `name='<filename>' and trashed=false`, page size 1, and single quotes in filenames escaped.
  4. A failed lookup (non-OK list response) throws with status and body; an empty result is an empty pull, not an error.
  5. Push updates the resolved file in place; the returned revision is the new `modifiedTime`.
- **Data:** config keys `accessToken`, `refreshToken`, `clientId`, `clientSecret`, `fileId`, `space`, `filename` inside `sync_configs.config_json`; secrets masked per DISC-356; no schema change.
- **API and events:** none beyond the orchestrator; outbound calls to `www.googleapis.com` and `oauth2.googleapis.com`.
- **UI:** provider picker entry "Google Drive" with space choice (hidden app data or visible Drive file) and token fields; trashed-file fallthrough keeps "file moved to trash" from dead-ending sync.
- **Repo placement:** `packages/db/src/cloud-sync.ts` (`resolveGDriveToken` line 355, `findGDriveFile` line 382, `gdrivePull` line 409, `gdrivePush` line 431).
- **Dependencies:** DISC-348, DISC-356.
- **Acceptance:**
  - [ ] A trashed configured `fileId` falls through to name search instead of failing.
  - [ ] `appDataFolder` is the default space and `drive` is used only on exact match.
  - [ ] Filenames containing single quotes do not break the search query.
  - [ ] Token refresh happens once per run, not once per file call.
  - [ ] The recorded revision equals the pushed file's `modifiedTime`.
- **Test plan:** unit tests with scripted responses for refresh, trashed file, and empty search; manual script against a throwaway Google account's appDataFolder.
- **Sources:** code as read at 37105ab (verified); Google Drive API behavior unverified against the live service.
- **Baseline:** [x] `packages/db/src/cloud-sync.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-352 WebDAV cloud sync adapter

- **Parent / sub-features:** DISC-348.
- **What it does:** The WebDAV adapter syncs against any server that supports plain GET and PUT on a file URL: Nextcloud, Koofr, Fastmail, Box, Synology and self-hosted servers. Authentication is HTTP Basic (username and password) or a Bearer token, and the revision comes from the ETag or Last-Modified header.
- **Rules and edge cases:**
  1. The target URL is required; an empty value throws naming the expected shape, and the parsed protocol must be `https:` or `http:` (plain HTTP is allowed for self-hosted LAN servers, the user opted into that URL).
  2. Basic auth is sent when either username or password is configured (missing half becomes an empty string in the credentials); Bearer is used only when no Basic credentials exist.
  3. Pull is a plain GET; 404 means no remote snapshot, other non-OK statuses throw with status and body.
  4. Pull revision prefers the `etag` header, then `last-modified`, then null; push revision prefers the response `etag`, then the push timestamp.
  5. Push sends `Content-Type: application/json; charset=utf-8` with the full payload; servers without ETag support still record a timestamp revision so the settings screen stays honest about ordering.
- **Data:** config keys `url`, `username`, `password`, `token` inside `sync_configs.config_json`; `password` and `token` masked per DISC-356; no schema change.
- **API and events:** none beyond the orchestrator; outbound calls to the user-configured URL.
- **UI:** provider picker entry "WebDAV" with URL, username, password or token fields; the plain-HTTP consequence is explained next to the URL field.
- **Repo placement:** `packages/db/src/cloud-sync.ts` (`webdavHeaders` line 487, `validateWebdavUrl` line 498, `webdavPull` line 509, `webdavPush` line 526).
- **Dependencies:** DISC-348, DISC-356; research `sync-protocols-webdav-caldav-10.md` (comparison only).
- **Acceptance:**
  - [ ] Non-HTTP protocols (for example `ftp:`) are rejected before any network call.
  - [ ] A 404 GET reports "no snapshot" without throwing.
  - [ ] ETag is preferred over Last-Modified when both are present.
  - [ ] Basic auth is never combined with a Bearer header on the same request.
  - [ ] A server without ETag still yields a non-null revision after push.
- **Test plan:** unit tests with scripted responses for auth shapes, 404 and header variants; manual script against a local Nextcloud container.
- **Sources:** code as read at 37105ab (verified); `../research/sync-protocols-webdav-caldav-10.md` for protocol background (comparison only).
- **Baseline:** [x] `packages/db/src/cloud-sync.ts`.
- **Arabic and RTL:** no direction-specific behavior.
