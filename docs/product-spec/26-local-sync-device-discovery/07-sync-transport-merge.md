# 26. Local sync: transport, sessions and merge rules

**Status:** reachable - `apps/web/src/platform/reminders.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-errors.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries bind the discovery and pairing work (files 01 to 06) to the existing merge machinery: `mergeBackup` in `packages/db/src/sync.ts` (natural keys, tombstones, LWW, ID remapping, FSRS replay), the E2EE envelope in `packages/core/src/sync-crypto.ts`, and the channel transport architecture in `packages/core/src/share-channels/transport.ts` (`SyncCoordinator`, `HttpChannelTransport`, `TransportError` codes, retry policy, host policy). Existing behavior is cited with its file; new behavior is marked.

### LSYN-001 LAN sync transport over loopback-free HTTP with TLS

- **Parent / sub-features:** DISC-001. Children: LSYN-002 session lifecycle, LSYN-003 encryption, LSYN-004 resume.
- **What it does:** After pairing, one device hosts a short-lived HTTPS listener and the other pulls and pushes change sets through it, reusing the channel-sync shape (`SyncCoordinator` over a `ChannelTransport`) on a local socket.
- **Rules and edge cases:**
  1. The host policy in `packages/core/src/share-channels/host-policy.ts` today allows https only and never LAN or private addresses (`allowHttpLoopback` covers loopback only, for dev and tests). A LAN transport needs a deliberate new policy option that admits private addresses on paired sessions only (`new`), never from request input (mirrors the comment in `share-channel-sync.ts`).
  2. The listener lives only for the session: it binds port 0, serves the paired peer's requests, and closes at session end.
  3. TLS identity comes from the pairing exchange (DISC-031); there is no CA and no self-signed cert acceptance prompt.
  4. Timeouts and retries reuse the existing defaults (10 s timeout, up to 3 attempts, 250 ms exponential backoff) unless a LAN-specific reason overrides them.
  5. Body limits follow `MAX_MANIFEST_BODY_BYTES` (16 MB, existing); larger change sets split into chunks (LSYN-004).
- **Data:** `sync_sessions` (DISC-018): `id`, `peer_id`, `transport`, `role`, `state`, `started_at`, `ended_at`, `bytes_in`, `bytes_out`, `last_error`.
- **API and events:** `LanTransport` implements the existing `ChannelTransport` interface (`new` class); same fetch and publish shape as `HttpChannelTransport`.
- **UI:** Session progress inside the Nearby sheet.
- **Repo placement:** `packages/core/src/local-sync/lan-transport.ts` (`new`), listener in `apps/native` (`new`; desktop and Android shell), policy change in `packages/core/src/share-channels/host-policy.ts` (existing, extend).
- **Dependencies:** DISC-031, LSYN-002, LSYN-003.
- **Acceptance:**
  - [ ] The LAN policy admits private addresses only for paired sessions.
  - [ ] The listener is unreachable after session end (port closed test).
  - [ ] No request leaves the paired socket unencrypted.
- **Test plan:** Unit tests on the policy gate; integration test with two local listeners.
- **Sources:** `packages/core/src/share-channels/transport.ts` and `host-policy.ts` (existing code); `packages/db/src/share-channel-sync.ts` transport-options comment (existing).
- **Baseline:** [~] The coordinator, error model and host policy exist; the LAN transport is [ ].
- **Arabic and RTL:** No direction-specific behavior.

### LSYN-002 Sync session lifecycle

- **Parent / sub-features:** LSYN-001.
- **What it does:** A sync session is one bounded exchange between two paired devices, with explicit states from connect to close and a record written either way.
- **Rules and edge cases:**
  1. States: `connecting`, `connected`, `exchanging`, `merging`, `done`, `failed`.
  2. Every session writes a `sync_sessions` row, success or failure, matching the existing rule that every sync attempt is recorded (SyncCoordinator behavior, existing).
  3. A session has one active direction at a time: pull manifest, push changes, merge, then swap roles for the reverse direction.
  4. Sessions are single-peer; multi-device sync is sequential pairwise sessions, never a mesh broadcast of data.
  5. A session that loses its transport moves to `failed` with the transport error code and is resumable (LSYN-004).
  6. Concurrent sessions with the same peer are refused with `already_active`.
- **Data:** `sync_sessions` as in LSYN-001; `last_error` carries a `TransportErrorCode` (existing enum).
- **API and events:** Session events drive the progress UI: `state_change`, `progress(bytes)`, `done(summary)`, `failed(code)`.
- **UI:** Progress sheet with bytes, state and a cancel that is honored within one second.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`), records repo `packages/db/src/repos/sync-sessions.ts` (`new`).
- **Dependencies:** LSYN-001, LSYN-004, LSYN-009.
- **Acceptance:**
  - [ ] Every session path writes exactly one record.
  - [ ] A duplicate session attempt is refused with `already_active`.
  - [ ] Cancel stops the session and records it.
- **Test plan:** Unit tests on the state machine; integration test on cancel mid-transfer.
- **Sources:** `SyncCoordinator` and `SyncRecord` in `packages/core/src/share-channels/transport.ts` (existing pattern).
- **Baseline:** [~] Record-every-attempt pattern exists for channels; pairwise sessions are [ ].
- **Arabic and RTL:** Progress copy localized; byte counts use locale numerals.

### LSYN-003 Encryption on local transports

- **Parent / sub-features:** LSYN-001.
- **What it does:** Every payload on every local transport (LAN, BLE, Wi-Fi Direct, Multipeer) is wrapped in the existing E2EE envelope before it leaves the process, so transport choice never changes confidentiality.
- **Rules and edge cases:**
  1. The envelope is `EncryptedSyncEnvelope` v1: PBKDF2-SHA256 (default 210,000 iterations) with a fresh 16-byte salt, AES-256-GCM with a fresh 12-byte IV and 128-bit tag (existing `sync-crypto.ts`).
  2. The passphrase input comes from the pairing key (DISC-031), not from a typed password.
  3. The 128-bit GCM tag detects a wrong key or tampering; decryption failure aborts the session with `failed(encryption)` and no partial merge.
  4. Envelope fields are validated by the existing zod schema (`encryptedSyncEnvelopeSchema`); iteration counts outside 10,000 to 2,000,000 are rejected.
  5. No plaintext record, natural key, tombstone or TXT map rides any transport, including BLE (DISC-025).
- **Data:** None new; envelope fields as in the existing schema.
- **API and events:** `failed(encryption)` session failure code.
- **UI:** Lock badge per session; failure copy explains the pair may need re-pairing.
- **Repo placement:** `packages/core/src/local-sync/envelope.ts` (`new`) calling `packages/core/src/sync-crypto.ts` (existing).
- **Dependencies:** DISC-031, LSYN-001, DISC-025.
- **Acceptance:**
  - [ ] Captured traffic on any transport shows only envelope fields.
  - [ ] A bit-flipped ciphertext aborts the session with no merge.
- **Test plan:** Unit tests on envelope round trip and tamper abort; capture inspection on a manual run.
- **Sources:** `packages/core/src/sync-crypto.ts` (existing code).
- **Baseline:** [x] Envelope, KDF and schema exist. [ ] Transport wiring.
- **Arabic and RTL:** No direction-specific behavior.

### LSYN-004 Resume after interruption

- **Parent / sub-features:** LSYN-002.
- **What it does:** A dropped session resumes from its last acknowledged chunk instead of restarting, across process restarts.
- **Rules and edge cases:**
  1. Transfers chunk at the 16 MB body cap; each chunk is acknowledged before the next is sent.
  2. The sender persists `last_acked_chunk` on the session record, so an app restart resumes instead of duplicating.
  3. The receiver writes incoming chunks to a staging area (`new`) and merges only after the final chunk verifies; a crashed receiver leaves a resumable staging file, never a half-merged database.
  4. Resume re-derives the manifest and skips chunks whose checksums already landed.
  5. A session stale for over 24 hours (proposal) is abandoned: staging is deleted and the record closes as `failed(abandoned)`.
- **Data:** `sync_sessions.last_acked_chunk`, `staging_path` (`new`).
- **API and events:** `resume(sessionId)` continues a failed session.
- **UI:** Resume affordance on a failed session with its progress preserved.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`), staging under the app data directory (`new`).
- **Dependencies:** LSYN-002, LSYN-001.
- **Acceptance:**
  - [ ] A killed session resumes at the next chunk, verified by chunk counters.
  - [ ] A crash between chunks leaves the database untouched.
  - [ ] Abandoned staging is cleaned up.
- **Test plan:** Fault-injection integration tests (drop at 10, 50, 90 percent); unit tests on the resume manifest diff.
- **Sources:** Chunking and checksum basis: `checksum-mismatch` handling and `MAX_MANIFEST_BODY_BYTES` in `packages/core/src/share-channels/` (existing). Resume design is ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### LSYN-005 Auto-sync rules between paired devices

- **Parent / sub-features:** LSYN-002.
- **What it does:** Paired devices can sync automatically when they meet, under rules the user controls, instead of only on manual tap.
- **Rules and edge cases:**
  1. Modes per trusted peer: manual only, on meeting (when discovery resolves the peer), or on a schedule while both are on the same network.
  2. Auto-sync never starts while the device is on battery-saver, metered connection hints from the OS, or below 20 percent battery (proposal thresholds), unless the user overrides per session.
  3. Auto-sync syncs content changes only; settings that are device-local (DISC-034, DEVICE_LOCAL_TABLES) never move.
  4. A change summary (counts only, no content) shows after each auto-sync.
  5. Auto-sync failures notify once per day per peer, not per attempt.
- **Data:** `trusted_peers.sync_mode` (`new`: `manual|on_meeting|scheduled`), `last_auto_notify_at`.
- **API and events:** Same session events; notification hooks into the existing reminder path (`apps/web/src/platform/reminders.ts`, existing).
- **UI:** Per-peer mode picker on the trusted devices page.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** DISC-034, LSYN-002, DISC-015.
- **Acceptance:**
  - [ ] On-meeting mode starts a session within seconds of a resolve.
  - [ ] Battery and saver gates block auto-sync with a logged reason.
  - [ ] Failure notifications throttle to one per day per peer.
- **Test plan:** Unit tests on gate logic; manual on-meeting run.
- **Sources:** Battery and radio basis: `../research/local-discovery-sync-08.md` sections 5.2 and 10 (verified). Modes are our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Mode names localized.

### LSYN-006 Merge rules: natural keys and dedupe

- **Parent / sub-features:** LSYN-002.
- **What it does:** Incoming change sets merge into the local database with the existing `mergeBackup`: non-destructive union semantics, natural-key identity, exact dedupe on leaf tables and ID remapping across foreign keys.
- **Rules and edge cases:**
  1. The payload schema is validated before any write; an invalid backup file fails with the exact path of the first issue (existing `mergeBackup` behavior).
  2. Unknown tables abort the merge with their names listed (existing behavior); a newer peer's unknown tables are never half-applied.
  3. Rows are keyed by natural keys (`computeRecordNaturalKey`, existing), for example decks by name, notes by title, cards by deck plus source key or content, so two devices do not duplicate the same logical record.
  4. Exact-duplicate leaf rows (quick captures, task views, time logs, reminders, attachments, counter logs) collapse on identity (existing EXACT_DEDUPE_TABLES).
  5. Colliding offline integer IDs are remapped across foreign key chains inside one atomic transaction (existing behavior).
  6. The whole merge runs in one transaction with deferred foreign keys; any failure rolls back completely (existing behavior).
- **Data:** Existing tables plus `sync_tombstones`; no new content tables in this entry.
- **API and events:** Merge result `{inserted, updated, tombstoned, cardsToReplay}` feeds the session summary.
- **UI:** Post-sync summary lists inserted, updated and deleted counts.
- **Repo placement:** `packages/db/src/sync.ts` (existing `mergeBackup`); local-sync adapter `packages/core/src/local-sync/merge-adapter.ts` (`new`).
- **Dependencies:** LSYN-002, LSYN-007, LSYN-008.
- **Acceptance:**
  - [ ] Merging the same payload twice changes nothing the second time.
  - [ ] An unknown table aborts with a clear error and no writes.
  - [ ] A failing merge leaves the database byte-identical (rollback test).
- **Test plan:** Existing merge tests plus adapter tests with two-device fixtures.
- **Sources:** `packages/db/src/sync.ts` (existing code, verified at 37105ab).
- **Baseline:** [x] `mergeBackup` exists with these rules. [ ] Local-sync adapter.
- **Arabic and RTL:** Natural keys that embed titles or content compare on exact stored strings; NFC normalization of Arabic titles is a requirement on the naming layer (DISC-007), noted here as a dependency.

### LSYN-007 Deletes and tombstones across devices

- **Parent / sub-features:** LSYN-006.
- **What it does:** A delete on one device stays deleted everywhere: tombstones union-merge, and a newer tombstone beats an older row.
- **Rules and edge cases:**
  1. Deleting a row snapshots its natural key first and writes the tombstone only after the delete succeeds (existing `pendingTombstone`); a failed tombstone write never fails the user's delete (existing best-effort comment).
  2. Tombstones union-merge with max `deleted_at` wins on conflict (existing upsert).
  3. Incoming rows tombstoned more recently are skipped; local rows with a newer tombstone are pruned, even when the incoming set has no rows for that table (existing behavior).
  4. A device that still holds an old duplicate can re-add it until the tombstone arrives (documented limitation in the existing code); the UI never claims instant global delete.
  5. Tombstones are part of every change set, so a device that was offline for weeks still learns the delete.
- **Data:** `sync_tombstones(table_name, record_key, deleted_at)` (existing).
- **API and events:** Tombstone counts surface in the merge result (`tombstoned`).
- **UI:** Sync summary shows deletions applied.
- **Repo placement:** `packages/db/src/sync.ts` (existing); no new files.
- **Dependencies:** LSYN-006.
- **Acceptance:**
  - [ ] A delete on device A removes the row on device B after one session.
  - [ ] A row re-created after the tombstone (newer timestamps) survives.
  - [ ] The re-add limitation is covered by a test and a doc note.
- **Test plan:** Existing tombstone tests plus a two-device delete-propagation fixture.
- **Sources:** `packages/db/src/sync.ts` (existing code, verified).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** No direction-specific behavior.

### LSYN-008 Conflicts: last-writer-wins and FSRS replay

- **Parent / sub-features:** LSYN-006.
- **What it does:** When the same logical record changed on both devices, the merge resolves it with last-writer-wins on mutable fields and replays card scheduling state so reviews from both devices count.
- **Rules and edge cases:**
  1. Mutable conflicts resolve by LWW plus tombstones (existing `mergeBackup` contract).
  2. Append-only histories (review logs, counters) union-merge, so no review is lost (existing).
  3. Cards that gained review log entries get their FSRS-6 state replayed after merge (existing `cardsToReplay` behavior), so scheduling reflects both devices.
  4. Per-file text merge heuristics (diff-match-patch style) used by note apps (Obsidian comparison, `../research/obsidian-inventory-05-sync.md` section 5) are not adopted for field-level records; our merge is per row, comparison only.
  5. A conflict between a tombstone and an edit resolves for the tombstone when the delete is newer (LSYN-007).
- **Data:** None new.
- **API and events:** Merge result counts feed the summary.
- **UI:** Summary shows updated counts; no per-conflict picker in v1 (conflicts resolve deterministically).
- **Repo placement:** `packages/db/src/sync.ts` (existing).
- **Dependencies:** LSYN-006, LSYN-007.
- **Acceptance:**
  - [ ] Reviews done offline on two devices both appear after sync.
  - [ ] Card scheduling state matches a replay over the union of logs.
  - [ ] A newer delete beats an older edit.
- **Test plan:** Existing FSRS replay tests plus two-device conflict fixtures.
- **Sources:** `packages/db/src/sync.ts` (existing code); comparison note `../research/obsidian-inventory-05-sync.md` section 5 (comparison only).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** No direction-specific behavior.

### LSYN-009 Error catalog for local sessions

- **Parent / sub-features:** LSYN-002.
- **What it does:** Local sessions reuse the channel transport error codes and add the pairing and platform codes, so every failure has one name everywhere.
- **Rules and edge cases:**
  1. Existing codes (existing enum `TransportErrorCode`): `network`, `http`, `invalid-manifest`, `checksum-mismatch`, `unauthorized`, `not-found`, `timeout`, `host-refused`, `too-large`.
  2. Local additions (`new`): `pair_revoked`, `already_active`, `encryption`, `permission_denied`, `peer_left`, `unsupported_version`, `transport_unavailable`, `abandoned`.
  3. Retryability follows the existing rule: network, timeout and 5xx-class http retry; `host-refused` and `too-large` never retry (existing). Local additions never retry automatically except `peer_left` after a fresh resolve.
  4. Every session failure records the code and message on the session row (existing record pattern).
  5. UI copy keys off the code, never off the message text.
- **Data:** `sync_sessions.last_error` stores the code.
- **API and events:** Failure events carry the code.
- **UI:** Failure screen per code with a next action.
- **Repo placement:** `packages/core/src/local-sync/errors.ts` (`new`), reusing `TransportErrorCode` from `packages/core/src/share-channels/transport.ts` (existing).
- **Dependencies:** LSYN-002, DISC-036.
- **Acceptance:**
  - [ ] Every code has a UI copy entry and a test that produces it.
  - [ ] Retry behavior matches the table per code.
- **Test plan:** Unit tests per code; copy review.
- **Sources:** `packages/core/src/share-channels/transport.ts` (existing code).
- **Baseline:** [~] Channel codes exist; local additions are [ ].
- **Arabic and RTL:** Copy localized; codes stay English for support.

### LSYN-010 Local sync log and diagnostics

- **Parent / sub-features:** LSYN-002.
- **What it does:** A per-device log records discovery, pairing and session events with timestamps and reason codes, so support can reconstruct what happened without seeing content.
- **Rules and edge cases:**
  1. Log entries carry timestamp, event type, peer alias or id, transport and reason code; never content, titles or natural keys.
  2. The log is device-local and excluded from backup and sync (DEVICE_LOCAL pattern).
  3. The log persists across restarts (unlike the Obsidian comparison log, which does not persist; comparison only) with a rolling cap (proposal: 1,000 entries).
  4. The user can export the log as text for support; export runs through the save dialog (existing capability `dialog:allow-save`, `fs:allow-write-file`).
  5. Filters: by peer, by transport, by outcome; search over reason codes.
- **Data:** `local_sync_log` table (`new`, device-local, excluded from backup).
- **API and events:** All discovery, pairing and session events write entries.
- **UI:** Log screen under the trusted devices page with filters and export.
- **Repo placement:** `packages/db/src/repos/local-sync-log.ts` (`new`), writer in `packages/core/src/local-sync/log.ts` (`new`).
- **Dependencies:** LSYN-002, DISC-036.
- **Acceptance:**
  - [ ] A support export contains no content strings (tested with seeded data).
  - [ ] The log is absent from backups (schema test).
  - [ ] Rolling cap enforced.
- **Test plan:** Unit tests on writes, cap and exclusion; export inspection.
- **Sources:** `packages/db/src/backup.ts` DEVICE_LOCAL pattern (existing); comparison note `../research/obsidian-inventory-05-sync.md` section 6.2 (log persistence, comparison only).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Log UI localized; exported log stays English with reason codes.
