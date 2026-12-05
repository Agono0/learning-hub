# 11.5 Privacy defaults

**Status:** reachable - `apps/web/app/settings/account/page.tsx` exists and the import graph reaches it; `packages/core/tests/share-channels-host-policy-translated.test.ts` imports it; not driven in a browser.

These entries state what leaves the device, what leaves the workspace and what a person can turn off. They assume the local-first rules in 12 and the backup rules in 27. Paths checked at branch head `472d86fa`.

### PRM-050 Local-first by default

- **Parent / sub-features:** children PRM-050.1 (no sync until enabled), PRM-050.2 (provider choice), PRM-050.3 (offline parity)
- **What it does:** A new install keeps every page, card, review and setting on the device. Cloud sync starts only after the user picks a provider and confirms, and every feature works with sync off.
- **Rules and edge cases:**
  - 1. No network write happens before a provider is configured; the sync layer is inert with no `sync_configs` row.
  - 2. The provider setup screen names what will leave the device: the database file, in encrypted or plain form depending on the choice, and nothing else.
  - 3. Turning sync off keeps local data and stops all uploads; it never deletes local rows.
  - 4. A feature that needs the network (AI calls, shared channels, leagues) says so in its own UI and degrades to a local path or a clear unavailable state.
  - 5. The settings page shows one line per network feature with its current state: `off`, `on`, `needs account`.
  - 6. `DEVICE_LOCAL_TABLES` in `packages/db/src/backup.ts` lists the tables that never travel (`sync_configs`, `focus_bridge`, `online_identity`, `push_subscriptions`); a new table must be added there or to a sync allowlist, and a test fails when a table is in neither list.
- **Data:** `sync_configs` exists and is device local; no change to the schema.
- **API and events:** no new route; the sync execution entry is `executeCloudSync` in `packages/db/src/cloud-sync.ts`.
- **UI:** Settings, Sync: provider picker, an encrypted toggle (27), and the per-feature network list.
- **Repo placement:** Real: the surface is `apps/web/app/settings/privacy/page.tsx` rendering `apps/web/src/components/PrivacyNetworkPanel.tsx`. Not built: `packages/core/src/permissions/privacy.ts`; `packages/core/src/permissions/` holds guard, redact, network-inventory and tokens, and nothing sets privacy defaults.
- **Dependencies:** PRM-051, ENC-001, 12.
- **Acceptance:**
  - [ ] No network write happens before a provider is configured.
  - [ ] Turning sync off never deletes local rows.
  - [ ] Every network feature states its state in settings.
  - [ ] A table in neither the device-local set nor the sync allowlist fails a test.
- **Test plan:** unit (table classification), handler (sync disabled path), UI (settings list), manual script (fresh install, use every feature offline).
- **Sources:** our design; `packages/db/src/backup.ts` and `packages/db/src/cloud-sync.ts` are the proof of the current opt-in path.
- **Baseline:** `[x]` `DEVICE_LOCAL_TABLES` and `executeCloudSync` exist in `packages/db/src/backup.ts` and `packages/db/src/cloud-sync.ts`; `[~]` there is no per-feature network list.
- **Arabic and RTL:** The provider names stay LTR; the state words (`off`, `on`, `needs account`) are translated and sit at the row end, which is the left edge in RTL.

### PRM-051 AI provider secrets never enter a backup or a share

- **Parent / sub-features:** children PRM-051.1 (device-local columns), PRM-051.2 (restore refuses keys), PRM-051.3 (new column test)
- **What it does:** An API key, a custom header or a base URL for an AI provider is device local. A backup or a sync snapshot never carries it, and a restore never applies one from an untrusted file.
- **Rules and edge cases:**
  - 1. The key, headers, provider, model and base URL are all device local; `AI_ENDPOINT_COLUMNS` in `packages/db/src/backup.ts` names the endpoint columns.
  - 2. A restore from a file that contains any of those columns ignores them and keeps the local row.
  - 3. A device with no local row gets defaults: no provider, no base URL.
  - 4. `holdsAiSecret` is the single check used before rendering a warning or blocking an export.
  - 5. A new column whose name matches `key`, `token`, `secret`, `password` or `header` must be listed in `AI_ENDPOINT_COLUMNS` or in an explicit allowlist, and a test fails otherwise.
  - 6. A share envelope never carries settings at all, only content.
- **Data:** `ai_settings` local columns per `AI_ENDPOINT_COLUMNS`; no migration.
- **API and events:** `aiSettingsOverlay` applies the device-local values over a restored snapshot.
- **UI:** Settings, AI: the key field shows `stored on this device only` and the backup screen states that keys are excluded.
- **Repo placement:** db `packages/db/src/backup.ts`, tests `packages/db/tests/backup-secrets.test.ts` (new), settings page `apps/web/app/settings/ai/page.tsx` (extend).
- **Dependencies:** PRM-050, ENC-050, 09 (AI).
- **Acceptance:**
  - [ ] A backup never contains an AI key, header or base URL.
  - [ ] A restore ignores those columns.
  - [ ] A new secret-like column without a listing fails a test.
  - [ ] The UI states the device-local scope.
- **Test plan:** unit (backup projection, restore overlay), migration lint (column name check), UI (key field note), manual script (backup with a key set, inspect the file).
- **Sources:** our design; `holdsAiSecret`, `aiSettingsOverlay` and `AI_ENDPOINT_COLUMNS` in `packages/db/src/backup.ts` are the existing proof.
- **Baseline:** `[x]` `holdsAiSecret` and `aiSettingsOverlay` exist in `packages/db/src/backup.ts`; `[ ]` the name-based test does not exist.
- **Arabic and RTL:** The key field is LTR and masked; the note is translated and never includes the key prefix.

### PRM-052 Share envelopes carry no addresses or device ids

- **Parent / sub-features:** children PRM-052.1 (envelope fields), PRM-052.2 (strict schema), PRM-052.3 (import check)
- **What it does:** A shared deck or course envelope carries content, a title, a count and a checksum. It carries no email address, no account id and no device id, so a forward cannot leak the author's account.
- **Rules and edge cases:**
  - 1. The envelope is `shareEnvelopeSchema` in `packages/core/src/share/index.ts`: `v`, `schema`, `type`, `exportedAt`, `metadata` (`title`, `itemCount`, optional `author`, optional `description`), `data`, `checksum`.
  - 2. `metadata.author` is a display string the user types, never an account handle filled automatically.
  - 3. The schema is strict: an unknown key fails validation instead of being carried through.
  - 4. Importing an envelope that contains an email-like or uuid-like value in `metadata.author` shows it to the user before saving and never writes it to the database.
  - 5. `data` may contain card text and course structure, never a `user_id`, `device_id` or `email` field; a unit test walks the import mapping and rejects those keys.
  - 6. The checksum covers the whole envelope, so an edited author field invalidates the checksum.
- **Data:** no table change; `shareEnvelopeSchema` gains `.strict()` in `packages/core/src/share/index.ts`.
- **API and events:** `encodeShareString` and `decodeShareString` are the only codec paths.
- **UI:** Export dialog asks for a display name for `author` with an empty default and the note `shown to whoever opens the file`.
- **Repo placement:** core `packages/core/src/share/index.ts`, tests `packages/core/tests/share-envelope.test.ts` (new), handler `apps/web/src/server/handlers/share/export/route.ts` (extend existing).
- **Dependencies:** PRM-035, PRM-051, 14.
- **Acceptance:**
  - [ ] The schema rejects unknown keys.
  - [ ] The author field is never auto-filled from the account.
  - [ ] Import rejects id-like keys in content.
  - [ ] The checksum covers the whole envelope.
- **Test plan:** unit (strict schema, key walk, checksum), handler (export and import round trip), UI (author field), manual script (export, inspect JSON).
- **Sources:** our design; `shareEnvelopeSchema` in `packages/core/src/share/index.ts` is the current shape.
- **Baseline:** `[~]` `shareEnvelopeSchema` exists but is not strict and carries an optional free-text author; no test asserts the absence of ids.
- **Arabic and RTL:** A typed Arabic author name is stored as written; the export dialog explains that the name appears exactly as typed in any viewer.

### PRM-053 Stats and streaks are private unless shared

- **Parent / sub-features:** children PRM-053.1 (own-only default), PRM-053.2 (share a stats card), PRM-053.3 (revoke)
- **What it does:** Review counts, streaks, retention curves and level are visible only to the person who earned them. Sharing a stats card is an explicit act with its own audience, and revoking it takes effect immediately.
- **Rules and edge cases:**
  - 1. A stats page shows `Only you` beside the title while nothing is shared.
  - 2. Sharing a stats card creates a link with its own token (PRM-010) and a fixed field set: streak, weekly reviews, level, and the decks the user selects.
  - 3. A stats card never includes card text, deck names not selected, or the review log.
  - 4. Revoking the card kills the link and the page returns to `Only you`.
  - 5. A workspace member cannot read another member's stats through the workspace, only through a card the member shared.
  - 6. The friend stats schema `lh-stats/v1` in `packages/core/src/share/index.ts` is the only shape a shared card may take, and it carries a display username, not an account id.
- **Data:** `stats_cards(id, principal_id, token_hash, fields_json, created_at, revoked_at)`, migration `060`.
- **API and events:** `POST /api/stats/card`, `DELETE /api/stats/card`. Events `stats_card.created`, `stats_card.revoked`.
- **UI:** Stats page header with the `Only you` label and a `Share stats` action opening the field picker.
- **Repo placement:** core `packages/core/src/permissions/stats-privacy.ts` (new), handler `apps/web/src/server/handlers/stats/card/route.ts` (new), page `apps/web/app/stats/page.tsx` (new).
- **Dependencies:** PRM-010, PRM-017, 08.
- **Acceptance:**
  - [ ] Stats default to owner-only.
  - [ ] A card carries only the selected fields.
  - [ ] Revocation is immediate.
  - [ ] The card uses `lh-stats/v1` and a display name.
- **Test plan:** unit (field selection), handler (create, read, revoke), UI (label and picker), manual script (share, open in a private window, revoke).
- **Sources:** our design; `friendStatsSchema` (`lh-stats/v1`) in `packages/core/src/share/index.ts` is the current shared-stats shape.
- **Baseline:** `[~]` `friendStatsSchema` exists for a decentralized leaderboard; there is no per-user card and no revocation.
- **Arabic and RTL:** The card renders a mirrored layout and uses Arabic numerals when the viewer's locale is Arabic, while the stored value stays numeric.

### PRM-054 Account deletion and what remains

- **Parent / sub-features:** children PRM-054.1 (request), PRM-054.2 (grace period), PRM-054.3 (residual data list)
- **What it does:** Deleting an account removes the account, its sessions and its synced snapshots within 30 days, and the confirmation lists exactly what remains and for how long.
- **Rules and edge cases:**
  - 1. The request starts a 14 day grace period during which signing in cancels it; the screen says so before the confirm button.
  - 2. Local device data is not deleted by an account deletion, because the device is not the account; the screen offers a separate `Delete local data` action.
  - 3. Synced snapshots are deleted from the configured provider within 30 days; the user is told that the provider's own backups may persist beyond that and are outside our control.
  - 4. Audit events keep the principal id and replace the display name with `deleted account` (PRM-042).
  - 5. Shared content owned by the deleted account is transferred to the workspace owner before deletion, or deleted if the account owned the workspace.
  - 6. The confirmation lists: account row, sessions, synced snapshots, share links, tokens, invites. Each line says `deleted` or `kept`.
- **Data:** `accounts.deletion_requested_at`, `accounts.deleted_at`, migration `061`.
- **API and events:** `POST /api/account/delete`, `POST /api/account/delete/cancel`. Events `account.deletion_requested`, `account.deletion_cancelled`, `account.deleted`.
- **UI:** Settings, Account, `Delete account` with the residual list as a table and a typed confirmation of the handle.
- **Repo placement:** core `packages/core/src/permissions/account-deletion.ts` (new), handler `apps/web/src/server/handlers/account/delete/route.ts` (new), page `apps/web/app/settings/account/page.tsx`.
- **Dependencies:** PRM-042, PRM-055, PRM-009, 15.
- **Acceptance:**
  - [ ] A 14 day grace period with cancel exists.
  - [ ] Local data needs a separate action.
  - [ ] Provider backups are named as outside our control.
  - [ ] Every residual item is listed as deleted or kept.
- **Test plan:** unit (residual list per content type), handler (request, cancel, complete), UI (typed confirmation), manual script (delete a test account, check the provider).
- **Sources:** our design; the legal minimum is not asserted, and any country-specific requirement is marked `[unverified]` rather than guessed.
- **Baseline:** `[ ]` no account deletion path.
- **Arabic and RTL:** The typed confirmation compares the typed handle after trimming and case folding, so an Arabic handle typed on a different keyboard layout is still accepted or refused on its value, not its glyphs.

### PRM-055 Self-serve export of personal data

- **Parent / sub-features:** children PRM-055.1 (scope), PRM-055.2 (format), PRM-055.3 (delivery)
- **What it does:** A person can export everything the product holds about them from settings, in one archive, without asking support.
- **Rules and edge cases:**
  - 1. The archive contains: profile, settings, pages and cards the person owns, reviews, stats, audit events where they are the actor, and a list of workspaces they belong to.
  - 2. Content owned by someone else is excluded, even when the person can read it; the archive names the count excluded per workspace.
  - 3. The archive is JSON with one file per table plus a `manifest.json` listing counts and schema versions.
  - 4. Delivery is a download link that expires in 24 hours; the link is single use.
  - 5. The export is rate limited to one request per 24 hours (`proposal`) and the UI shows the next allowed time.
  - 6. The request is audited as `export.personal`.
- **Data:** no new table beyond `export_jobs` in PRM-035.
- **API and events:** `POST /api/account/export`, `GET /api/account/export/:id`. Event `export.personal`.
- **UI:** Settings, Account, `Export your data` with the scope list and the next allowed time.
- **Repo placement:** core `packages/core/src/permissions/personal-export.ts` (new), handler `apps/web/src/server/handlers/account/export/route.ts` (new), worker job `apps/worker/src/personal-export.ts` (new).
- **Dependencies:** PRM-035, PRM-054.
- **Acceptance:**
  - [ ] The archive covers every table with personal data.
  - [ ] Content owned by others is excluded and counted.
  - [ ] The link is single use and expires.
  - [ ] The request is rate limited and audited.
- **Test plan:** unit (table coverage list), worker test (archive assembly), handler (link expiry, second download refused), UI (scope list).
- **Sources:** our design.
- **Baseline:** `[ ]` no personal export.
- **Arabic and RTL:** The manifest keeps English table names; the UI lists them with Arabic labels so a person can tell what is included.

### PRM-056 Product analytics are opt-out and named

- **Parent / sub-features:** children PRM-056.1 (what is collected), PRM-056.2 (opt out), PRM-056.3 (no content)
- **What it does:** Product analytics record which features are used and how often, never what is inside a page, card or review. The setting is opt-out, the list of collected fields is shown, and turning it off stops collection on the next event.
- **Rules and edge cases:**
  - 1. Collected fields: app version, platform, a random install id, event name, a coarse duration bucket, and a success or failure flag.
  - 2. Never collected: page titles, card text, search queries, file names, email addresses, precise location.
  - 3. A search event records that a search happened and how many results returned, not the query text.
  - 4. Turning analytics off deletes the install id locally and stops sending; previously sent events are not recalled, and the screen says so.
  - 5. A fresh install asks once, on the same screen as the sync choice, with analytics off until the person answers.
  - 6. An event payload is validated against a typed schema before sending, and an unknown field fails the build of the payload rather than being dropped silently.
- **Data:** `settings.analytics_enabled boolean not null default false` until answered, then the answer; migration `062`.
- **API and events:** `POST /api/telemetry/events` (client to our endpoint only). Event names are a closed enum.
- **UI:** Settings, Privacy: `Usage analytics` switch, a `What is collected` expander listing the fields, and the note about past events.
- **Repo placement:** core `packages/core/src/permissions/analytics-privacy.ts` (new), handler `apps/web/src/server/handlers/telemetry/route.ts` (new), page `apps/web/app/settings/privacy/page.tsx` (new).
- **Dependencies:** PRM-050, PRM-057, 22.
- **Acceptance:**
  - [ ] The field list is shown in the UI.
  - [ ] Content and queries are never in an event.
  - [ ] Opt-out stops sending immediately.
  - [ ] Payloads are schema validated.
- **Test plan:** unit (payload schema rejects extra fields), handler (opt-out path sends nothing), UI (expander), manual script (opt out, use the app, check the network log).
- **Sources:** our design.
- **Baseline:** `[ ]` no telemetry endpoint and no privacy settings page.
- **Arabic and RTL:** The collected-field list is a definition list that mirrors, with field keys in LTR code spans and Arabic labels beside them.

### PRM-057 Third-party network calls are listed

- **Parent / sub-features:** children PRM-057.1 (inventory), PRM-057.2 (per-call disclosure), PRM-057.3 (blocked state)
- **What it does:** Settings lists every domain the app can contact, what triggers the call and what is sent. A person can block each category and the feature that needs it degrades with a clear message.
- **Rules and edge cases:**
  - 1. The inventory has one row per domain with: purpose, trigger, fields sent, and whether it is required for a feature.
  - 2. A new outbound domain fails a test unless it is added to the inventory.
  - 3. Blocking a category stops the call at the network layer, not only in the UI.
  - 4. A blocked category shows `Off in settings` on the feature that needs it, with a link back to the setting.
  - 5. AI provider calls are one category; a custom base URL adds a row the user typed.
  - 6. The inventory is generated from a typed constant, so the settings screen and the test read the same list.
- **Data:** no table; `NETWORK_INVENTORY` in core.
- **API and events:** none; the client reads the inventory for display.
- **UI:** Settings, Privacy, `Network` section with a table and a switch per category.
- **Repo placement:** core `packages/core/src/permissions/network-inventory.ts` (new), settings page `apps/web/app/settings/privacy/page.tsx`, test `packages/core/tests/network-inventory.test.ts` (new).
- **Dependencies:** PRM-050, PRM-056, PRM-051.
- **Acceptance:**
  - [x] Every domain in the codebase appears in the inventory (a test scans the provider sources and fails on a host that is missing).
  - [x] Blocking happens at the network layer (`networkFetch` in `@learning-hub/ai-adapters` refuses before sending).
  - [x] A blocked feature says why it is off (`privacy.network.blocked.<category>`).
  - [x] The custom AI base URL becomes its own row (`customBaseUrlRow`, tested); the panel shows it once the AI settings screen exposes the stored URL.
- **Test plan:** unit (inventory completeness by scanning fetch call sites), UI (table and switches), manual script (block AI, try a call).
- **Sources:** our design; the existing host policy in `packages/core/src/share-channels/host-policy.ts` is the precedent for an allowlist with a refusal reason.
- **Baseline:** AS-BUILT: `packages/core/src/permissions/network-inventory.ts` is the list, `/settings/privacy` renders it with one switch per category, and `setNetworkGuard` enforces a blocked category inside `networkFetch`. The media category is enforced at the only frame in the app (`SceneBackground` renders its still fallback when media is off, tested). Still to do: the custom base URL row needs the AI settings URL on the client, and there is no link-preview call site in the codebase yet, so that category has no caller to refuse.
- **Arabic and RTL:** Domain names render LTR in a code span; purpose strings are translated and the table mirrors without moving the domain column order.

### PRM-058 Crash reports are opt-in and redacted

- **Parent / sub-features:** children PRM-058.1 (opt-in), PRM-058.2 (redaction), PRM-058.3 (preview)
- **What it does:** A crash report is sent only if the person turns it on or presses send on a specific crash. The payload is redacted, and the exact payload can be previewed before it is sent.
- **Rules and edge cases:**
  - 1. Default is off; the crash dialog offers `Send details` and `Do not send`.
  - 2. The payload contains the stack trace, app version, platform and the last 20 log lines with paths and user text removed.
  - 3. Redaction removes email-shaped strings, absolute file paths, page titles and any string longer than 200 characters.
  - 4. The dialog shows the payload in a read-only box before sending.
  - 5. A sent report is stored with a random id and no account id.
  - 6. Turning the automatic option on applies to future crashes only and can be turned off at any time.
- **Data:** no new table; reports go to the error endpoint in 22.
- **API and events:** `POST /api/crash` with the redacted payload.
- **UI:** Crash dialog with the preview box and two actions; settings switch `Send crash reports automatically`.
- **Repo placement:** core `packages/core/src/permissions/redact.ts` (new), handler `apps/web/src/server/handlers/crash/route.ts` (new), page `apps/web/app/settings/privacy/page.tsx`.
- **Dependencies:** PRM-056, PRM-057, 22.
- **Acceptance:**
  - [ ] Crash reports are off by default.
  - [ ] Redaction covers the four listed patterns.
  - [ ] The payload is previewable.
  - [ ] No account id is attached.
- **Test plan:** unit (redaction patterns), handler (payload accepted and stored), UI (preview), manual script (throw a test error).
- **Sources:** our design.
- **Baseline:** `[ ]` no crash endpoint.
- **Arabic and RTL:** Arabic page titles are removed by the same redaction pass, which matches on length and on script-neutral patterns rather than on Latin letters only.

### PRM-059 Privacy notice versioning

- **Parent / sub-features:** children PRM-059.1 (version), PRM-059.2 (notice on material change), PRM-059.3 (no silent expansion)
- **What it does:** The privacy notice carries a version and a change summary. A material change to what is collected shows an in-app notice that names the change and the date, and the new collection does not start before the notice is shown.
- **Rules and edge cases:**
  - 1. The notice version is a date string `2026-11-29` plus an integer revision.
  - 2. A material change is: a new collected field, a new outbound domain, a new sharing default, or a new retention period.
  - 3. The in-app notice lists the change in one sentence and links to the full notice section.
  - 4. New collection is gated behind the notice for every account, including accounts created after the change.
  - 5. A non-material change (wording, formatting) bumps the revision without an in-app notice.
  - 6. The settings page shows the version the account last acknowledged.
- **Data:** `accounts.notice_version text`, `accounts.notice_acknowledged_at`, migration `063`.
- **API and events:** `POST /api/account/notice-ack`. Event `notice.acknowledged`.
- **UI:** A dismissible banner with one sentence and a `Read the change` link; the settings page shows the acknowledged version.
- **Repo placement:** core `packages/core/src/permissions/notice.ts` (new), handler `apps/web/src/server/handlers/account/notice/route.ts` (new), component `apps/web/src/components/NoticeBanner.tsx` (new).
- **Dependencies:** PRM-056, PRM-057, PRM-058.
- **Acceptance:**
  - [ ] The notice has a version and a change summary.
  - [ ] Material changes are listed by definition.
  - [ ] Collection waits for the notice.
  - [ ] The acknowledged version is visible.
- **Test plan:** unit (material change classification), handler (ack path), UI (banner), manual script (bump the version, sign in with an old account).
- **Sources:** our design.
- **Baseline:** `[ ]` no notice versioning.
- **Arabic and RTL:** The banner sentence is authored in Arabic rather than translated from the English sentence structure, so the change reads naturally with the date in the locale calendar.
