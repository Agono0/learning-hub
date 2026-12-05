# 12.03 Sync model, devices and conflicts

**Status:** reachable - `apps/web/src/components/pages/SyncStatusBar.tsx` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Baseline read at commit 37105ab: `packages/db/src/sync.ts` (`mergeBackup`, `computeRecordNaturalKey`, `pendingTombstone`, device rows, append-only table set), `packages/db/src/cloud-sync.ts` (`executeCloudSync`, providers dropbox, github, gdrive, webdav, AES-256-GCM with PBKDF2-SHA256 at 210k iterations), `packages/db/src/backup.ts` (`BACKUP_VERSION = 1`, device-local tables, `AI_ENDPOINT_COLUMNS`), and `apps/web/src/server/handlers/sync/route.ts` (actions `test`, `pull`, `push`, `sync`, device descriptor 8 to 64 characters). Today sync is a whole-snapshot merge with row-level last-write-wins, tombstones and append-only union. There is no operation log, no per-field clock, no conflict surface and no scheduled sync.

### HIS-030 What the sync model does today

- **Parent / sub-features:** parent HIS-000, children HIS-030.1
- **What it does:** States the current merge behavior in one place so settings, support and the rest of this spec describe it accurately instead of implying something stronger.
- **Rules and edge cases:**
  1. Merge is whole-snapshot: each device uploads a backup envelope and the receiver merges it with `mergeBackup`.
  2. Identity is by natural key (`computeRecordNaturalKey`), so two devices agree on a record without server ids.
  3. Mutable rows resolve by last-write-wins on the row, not per field, and the losing values are not kept.
  4. Append-only tables union-merge and never lose rows: `revlog`, `revlog_undos`, `xp_events`, `elo_events`, `friction_events`, `course_exam_attempts`, `study_coin_ledger`, `cognitive_telemetry_events`, `circadian_audio_sessions`, `dialectic_arena_debates`, `exposure_events`, `ei_attempts`, `rif_audits`.
  5. Colliding autoincrement ids are remapped through parent to child foreign keys in topological order.
  6. Tombstones delete rows and win over older edits.
  7. Device-local data never leaves the device and is never wiped by an incoming payload: `sync_configs`, `user_settings.ai_api_key`, `user_settings.ai_headers`, `online_identity`.
  8. The settings UI says "if two devices edit the same row, the later edit wins" in plain words, and the sync page links to this entry id.
- **Data:** no new tables. The entry documents existing behavior.
- **API and events:** none.
- **UI:** one explanatory paragraph on the sync settings page, plus a per-provider note.
- **Dependencies:** HIS-031, HIS-041.
- **Acceptance:**
  - [ ] The settings text matches rules 3 and 8 word for word.
  - [ ] A test asserts the append-only set in code equals the list in this entry.
- **Test plan:** a test that reads the append-only constant and compares it to a fixture list; manual read of the settings text.
- **Sources:** repo `packages/db/src/sync.ts` header and constants.
- **Baseline:** [x] Everything in rules 1 to 7 exists in `packages/db/src/sync.ts`. [ ] No settings text states the last-write-wins consequence.
- **Arabic and RTL:** The explanatory text is translated. It avoids the word "merge" where Arabic readers would read it as "combine without loss", since rule 3 does lose data.

### HIS-031 Target merge model decision

- **Parent / sub-features:** parent HIS-030, children HIS-031.1
- **What it does:** Records the decision about whether to keep row-level last-write-wins for cards and settings while moving page bodies to a text CRDT or operation log, and how the two coexist.
- **Rules and edge cases:**
  1. The decision record lives in `docs/adr/` and is referenced by COL-001, which owns the collaboration side of the same decision.
  2. Scope split is stated explicitly: pages and blocks may move to a CRDT, while cards, settings, counters and device rows stay on row last-write-wins.
  3. The record names the migration path: a dual-write window, a comparison job that merges the same page through both paths and asserts equality, then a switch.
  4. The record names the failure mode that would make us roll back, and the flag that does it.
  5. A page that never opened in the new editor keeps merging through `mergeBackup` during the window.
  6. The record states what happens to a page that two devices edited under the old path and then opened under the new one.
- **Data:** none. Documentation only.
- **API and events:** none.
- **UI:** none.
- **Dependencies:** COL-001, HIS-030.
- **Acceptance:**
  - [ ] The record exists and is linked from both COL-001 and HIS-030.
  - [ ] Scope split, migration path and rollback flag are each one section.
  - [ ] The dual-write equality job exists as a test.
- **Test plan:** the equality job is the test; review reads the record.
- **Sources:** `../research/anytype-inventory-04-sync-encryption-api.md` (ideas only, unverified), `../research/appflowy-inventory-09-offline-sync.md` (offline sync described).
- **Baseline:** [ ] No decision record for the merge model.
- **Arabic and RTL:** No direction-specific behavior.

### HIS-032 Device registry and identity

- **Parent / sub-features:** parent HIS-030, children HIS-032.1
- **What it does:** Lists the devices sharing a sync target, with names, last sync times and the ability to revoke one.
- **Rules and edge cases:**
  1. A device id is a stable client-generated UUID stored in localStorage, never derived from a database row, matching the existing route schema.
  2. A device row holds name (1 to 80 characters), platform, first seen, last seen and last sync revision.
  3. Device rows sync, so every device sees the roster, but the identity key pair stays device-local (`online_identity`).
  4. Renaming a device changes the label only and is recorded in the activity log (HIS-029).
  5. A device not seen for 90 days (proposal) is marked stale in the list and excluded from counts, but not deleted automatically.
  6. Revoking a device removes its row, rotates the sync passphrase if encryption is on, and states that already-downloaded data stays on that device (COL-035 rule 3 wording reused).
  7. The current device is always listed first and cannot be revoked from its own screen.
- **Data:** existing device rows from `upsertSyncDevice` and `touchSyncDevice`; add `revoked_at` and `last_revision`, migration 044.
- **API and events:** `GET /api/sync` (already returns devices), `DELETE /api/sync/devices/:id`; events `sync.device.revoked`.
- **UI:** device list on the sync page with last sync, rename, revoke.
- **Dependencies:** HIS-030, COL-035.
- **Acceptance:**
  - [ ] Device id survives a database rebuild because it lives in localStorage.
  - [ ] Revocation rotates the passphrase and keeps the caveat sentence.
  - [ ] Stale devices are marked, not deleted.
  - [ ] The current device cannot revoke itself.
- **Test plan:** unit tests for the roster functions; integration test with two devices; manual revoke.
- **Sources:** repo `packages/db/src/sync.ts` device functions and `apps/web/src/server/handlers/sync/route.ts` schema.
- **Baseline:** [~] Device upsert, touch and list exist. No revocation, no staleness rule, no last revision column.
- **Arabic and RTL:** Device names use `dir="auto"`. Times use the interface locale and the user's time zone.

### HIS-033 Sync status surface

- **Parent / sub-features:** parent HIS-030, children HIS-033.1
- **What it does:** Shows, without guessing, when sync last succeeded, whether changes are pending, what the last error was and which key version is in use.
- **Rules and edge cases:**
  1. Status fields: last successful sync time, last attempt time, pending change count, last error code and message, provider name, encryption on or off, key version.
  2. Pending change count is computed from local modification timestamps against the last synced revision, not from a stored counter that can drift.
  3. States are `idle`, `syncing`, `success`, `error`, `offline`, `paused`. The chip shows one at a time with the most severe winning.
  4. An error keeps the last success time visible, so "never synced" and "failed since Tuesday" look different.
  5. The chip appears in the header on every screen and in the sync page with detail.
  6. Status is device-local and never synced, so one device's error does not alarm another.
  7. A sync in progress shows progress by table count, not a fake percentage.
- **Data:** `sync_status(device_id, last_success_at, last_attempt_at, pending_count, last_error_code, last_error_message, key_version)` local table, migration 044.
- **API and events:** `GET /api/sync/status`; events `sync.started`, `sync.finished`, `sync.failed`.
- **UI:** header chip with popover, sync page detail block.
- **Dependencies:** HIS-030, HIS-036.
- **Acceptance:**
  - [ ] Pending count returns to zero after a successful sync and never goes negative.
  - [ ] An error keeps the previous success time visible.
  - [ ] Status is absent from synced tables, checked by the device-local list.
- **Test plan:** unit tests for the status machine; integration test with a failing provider; table-list assertion.
- **Sources:** repo `executeCloudSync` result shape (`ok`, `pulled`, `pushed`, `revision`, `syncedAt`).
- **Baseline:** [~] The status record and the surface exist. `packages/db/src/sync-status.ts` has `recordSyncAttempt` (:163), `recordSyncSuccess` (:175), `recordSyncFailure` (:212) and `getSyncStatus` (:270) returning a `SyncStatusView`, with `PushStats`, `SyncErrorEntry`, `SYNC_ERROR_KEEP = 20`, `SYNC_ERROR_MESSAGE_MAX = 300` and `classifySyncError` (:37); `apps/web/src/components/pages/SyncStatusBar.tsx` is the chip and `SyncDiagnosticsPanel.tsx` the detail block. [ ] Not audited in this pass: the six-state machine with severity precedence (rule 3) and progress by table count (rule 7), so neither is claimed.
- **Arabic and RTL:** Error messages are translated where we own them and shown as returned where the provider owns them. Times use locale format.

### HIS-034 Offline queue and replay

- **Parent / sub-features:** parent HIS-030, children HIS-034.1
- **What it does:** Keeps local changes made offline and sends them when the connection returns, in order, without duplicates.
- **Rules and edge cases:**
  1. Writes always go to the local database first. There is no separate outbound queue of operations in the snapshot model; "pending" means rows changed since the last synced revision.
  2. A sync attempt while offline is skipped with state `offline` and retried on the next trigger, never queued as a second pending job.
  3. Replay order is one merge per device in time order, so a device that was offline for days merges once, not once per change.
  4. If the local database changed while a pull was in flight, the merge runs again after the pull rather than overwriting local changes.
  5. A pending count over 10,000 rows (proposal) warns on the sync page and suggests syncing on a metered-free connection.
  6. A failed push keeps the local state intact and retries with backoff (HIS-036).
- **Data:** `sync_status.pending_count` and the local modification timestamps already on rows.
- **API and events:** none new.
- **UI:** pending count and warning on the sync page.
- **Dependencies:** HIS-033, HIS-036.
- **Acceptance:**
  - [ ] Offline sync attempts do not create queued jobs.
  - [ ] A local change during a pull is preserved and merged after.
  - [ ] The warning appears above the threshold.
- **Test plan:** integration tests with a fake provider that fails and recovers; concurrency test for the pull window.
- **Sources:** repo `cloud-sync.ts` pull and push flow.
- **Baseline:** [~] The pending count exists and is computed, not stored: `computePendingChanges` (`packages/db/src/sync-status.ts:307`) derives it from local modification timestamps against the last synced revision and returns null when the device has never synced, which is rule 2's requirement. [ ] Missing: the pull-window re-merge (rule 4), the warning above a row threshold (rule 5), and push backoff (rule 6).
- **Arabic and RTL:** The warning is translated.

### HIS-035 Clock skew and ordering

- **Parent / sub-features:** parent HIS-030, children HIS-035.1
- **What it does:** Prevents a wrong device clock from winning merges or ordering history, with a bound and a substitution rule.
- **Rules and edge cases:**
  1. Last-write-wins compares row `updated_at` values, so a device clock 3 days fast would win every conflict.
  2. Every merge records the receiving device's clock and the sender's declared clock. A skew over 5 minutes (proposal) marks the payload and substitutes the receive time for the ordering comparison.
  3. Substitution is logged in the merge result and shown in the sync detail as "clock corrected", with the amount.
  4. A device that repeatedly presents skewed timestamps (3 merges in a day) shows a persistent notice asking the user to check the device clock.
  5. History and activity ordering never depend on device clocks alone; entries carry a receive time from the merging device as a tiebreaker.
  6. Server-side timestamps are used where a server exists (share channels, leagues); local-only sync has no server, so the receive time is the only anchor and the spec says so.
- **Data:** `sync_clock_events(id, device_id, declared_skew_ms, substituted, created_at)` local, migration 044.
- **API and events:** merge result gains `clockCorrected` and `skewMs`.
- **UI:** sync detail line with the correction, persistent notice after repeated skew.
- **Dependencies:** HIS-030, HIS-002.
- **Acceptance:**
  - [ ] A payload with a 3 day fast clock is ordered by receive time and says so.
  - [ ] Skew under 5 minutes is not corrected.
  - [ ] Three skews in a day raise the notice.
- **Test plan:** fake-clock merge tests; unit test for the threshold; UI check of the notice.
- **Sources:** none external.
- **Baseline:** [ ] No skew handling. `mergeBackup` compares stored timestamps directly.
- **Arabic and RTL:** The notice is translated.

### HIS-036 Sync triggers and scheduling

- **Parent / sub-features:** parent HIS-030, children HIS-036.1
- **What it does:** Decides when sync runs: on app start, on a timer, after a burst of edits, and manually, without hammering a provider.
- **Rules and edge cases:**
  1. Triggers: app start, app foreground, every 5 minutes while the app is open (proposal), 30 seconds after a burst of edits ends, and manual.
  2. Minimum interval between automatic attempts is 60 seconds (proposal), regardless of triggers, so a loop cannot hammer the provider.
  3. A manual sync ignores the minimum interval once per 30 seconds.
  4. Failed attempts back off: 1, 2, 4, 8, 16, 30 minutes, then hold at 30 minutes until a manual sync or a successful foreground (proposal).
  5. A provider rate limit response (`429` or the provider's equivalent) sets the backoff to the provider's retry-after when present.
  6. Sync never runs while the device reports a metered connection unless the user allowed it (HIS-039).
  7. The desktop build syncs on a timer while running, and the mobile build only on foreground, because background execution is limited (area 25).
- **Data:** `sync_status.last_attempt_at` and backoff state in memory plus the status row.
- **API and events:** none new.
- **UI:** manual sync button, next attempt time on the sync page.
- **Dependencies:** HIS-033, HIS-037.
- **Acceptance:**
  - [ ] Automatic attempts never run closer than 60 seconds.
  - [ ] Backoff follows the schedule and holds at 30 minutes.
  - [ ] A provider retry-after overrides the schedule.
  - [ ] Metered connections block automatic sync unless allowed.
- **Test plan:** fake-clock scheduler tests; provider stub returning 429; metered-connection simulation.
- **Sources:** repo `cloud-sync.ts` provider calls for error shapes.
- **Baseline:** [ ] No scheduler. Sync runs only when the route is called.
- **Arabic and RTL:** Next-attempt time uses locale format.

### HIS-037 Sync error states and recovery

- **Parent / sub-features:** parent HIS-036, children HIS-037.1
- **What it does:** Names every sync failure with a code, a sentence and a recovery action, so a user knows whether to wait, re-enter a token or change provider.
- **Rules and edge cases:**
  1. Codes: `no_provider`, `missing_credentials`, `auth_failed`, `rate_limited`, `network_offline`, `provider_unavailable`, `payload_too_large`, `merge_conflict_blocked`, `passphrase_required`, `passphrase_wrong`, `corrupt_remote`, `unsupported_version`.
  2. Each code maps to one sentence and one action: open settings, retry, enter passphrase, choose another provider, update the app.
  3. `auth_failed` never retries automatically; it asks for credentials.
  4. `passphrase_wrong` retries only when the user changes the passphrase, and never more than 3 times in 10 minutes (proposal).
  5. `corrupt_remote` offers to upload the local state after a backup, and never deletes the remote copy automatically.
  6. `payload_too_large` reports the size and the provider's limit as returned, and suggests excluding assets (HIS-045).
  7. `unsupported_version` appears when the remote envelope version is newer than this build, and the action is update.
  8. The last error is visible on the sync page until a success clears it, with the time it happened.
- **Data:** `sync_status.last_error_code`, `last_error_message`.
- **API and events:** none new.
- **UI:** error block with code, sentence, action.
- **Dependencies:** HIS-033, HIS-036.
- **Acceptance:**
  - [ ] Every code has a sentence and an action, checked by a completeness test.
  - [ ] `auth_failed` does not retry automatically.
  - [ ] `corrupt_remote` requires a backup before upload.
- **Test plan:** completeness unit test; provider stubs per code; manual passphrase test.
- **Sources:** repo `cloud-sync.ts` error paths.
- **Baseline:** [~] A taxonomy exists: `classifySyncError` (`packages/db/src/sync-status.ts:37`) maps a failure message to a class, `recordSyncFailure` stores it as a `SyncErrorEntry` keeping the last 20 with times and a 300 character message cap. [ ] Missing: the recovery actions and states the entry lists beyond classification.
- **Arabic and RTL:** Sentences are translated; codes stay English.

### HIS-038 Selective sync scope

- **Parent / sub-features:** parent HIS-030, children HIS-038.1
- **What it does:** Lets a device sync part of the data: no media, or only selected decks and pages, for a phone with little space.
- **Rules and edge cases:**
  1. Scope options: everything, everything except assets, or selected top level containers (decks, courses, notebooks).
  2. Excluded assets are listed as placeholders with a download-on-demand action.
  3. A change to an excluded container still merges its metadata, so the list stays accurate while content is absent.
  4. Changing scope is a per-device setting, never global, and is stored in the device row.
  5. Turning scope off (back to everything) queues a full download and reports progress.
  6. Deleting a container that is excluded on this device still writes the tombstone, so it deletes everywhere.
  7. Scope never silently drops a row the user created on this device; local rows are always included in the outgoing payload.
- **Data:** `sync_scope(device_id, mode, included_container_ids_json, exclude_assets)`, migration 045.
- **API and events:** `PUT /api/sync/scope`.
- **UI:** scope picker on the sync page, placeholder assets with download.
- **Dependencies:** HIS-030, HIS-045, area 15 asset rules.
- **Acceptance:**
  - [ ] Excluded assets appear as placeholders and download on demand.
  - [ ] Tombstones still propagate for excluded containers.
  - [ ] Local rows are never excluded from the outgoing payload.
- **Test plan:** integration tests per mode; placeholder test; tombstone test.
- **Sources:** none external.
- **Baseline:** [ ] No selective sync. Payload is always `backupAll()`.
- **Arabic and RTL:** Container names use `dir="auto"`.

### HIS-039 Sync on metered connections

- **Parent / sub-features:** parent HIS-036, children HIS-039.1
- **What it does:** Stops sync from spending a user's mobile data without permission, and says so when it waits.
- **Rules and edge cases:**
  1. The device reports connection type where the platform exposes it, and the app treats unknown as metered only if the user set it that way.
  2. Default is to allow sync on any connection for text-only payloads and to block asset uploads over 1 MB on metered (proposal).
  3. The user can allow everything on metered, per device.
  4. When sync waits for an unmetered connection, the chip reads "waiting for Wi-Fi" and the manual button overrides once.
  5. The setting is per device and stored locally, never synced.
  6. A payload that would exceed the remaining data saver threshold is not sent, and the user is told the size.
- **Data:** `sync_status.paused` and a local setting `sync_on_metered`.
- **API and events:** none new.
- **UI:** setting row, chip state, manual override.
- **Dependencies:** HIS-036, HIS-045.
- **Acceptance:**
  - [ ] Unknown connection type does not silently block or allow; it follows the user setting.
  - [ ] Large asset uploads are blocked on metered by default.
  - [ ] The manual button overrides once.
- **Test plan:** unit tests with mocked connection objects; manual mobile check.
- **Sources:** none external. Platform connection APIs are `[unverified]` until read per platform (area 25).
- **Arabic and RTL:** The waiting sentence is translated.
- **Baseline:** [ ] No metered-connection awareness. Sync runs whenever it is called.

### HIS-040 Conflicts are shown, never dropped

- **Parent / sub-features:** parent HIS-030, children HIS-040.1 to HIS-040.2
- **What it does:** When two devices change the same thing in a way the merge cannot reconcile, the user sees both versions and chooses, instead of one silently winning.
- **Rules and edge cases:**
  1. The merge classifies each conflicting record: auto-resolved (append-only union, identical values), resolved by clock (with the loser recorded), or needs a decision.
  2. Needs-a-decision records produce a conflict copy: the losing content is written to a visible conflict container with a banner naming both devices and times.
  3. A conflict copy is created only for content types where content would otherwise be lost: page bodies, notes, long text fields. Short fields (title, dates, numbers) resolve by clock and log the loser in the conflict log.
  4. The banner offers: keep mine, keep theirs, keep both (as two blocks or two rows), or open the conflict log.
  5. Conflict copies are excluded from search results until resolved, so a duplicate does not pollute answers.
  6. A conflict copy leaves the visible list after resolution and stays in history for the retention window.
  7. The number of open conflicts appears on the sync chip and never blocks other sync work.
- **Data:** `sync_conflicts(id, table, record_key, field, local_json, remote_json, local_device, remote_device, detected_at, resolved_at, resolution)` plus conflict copies in a dedicated page or row marker, migration 046.
- **API and events:** `GET /api/sync/conflicts`, `POST /api/sync/conflicts/:id/resolve`; events `sync.conflict.detected`, `sync.conflict.resolved`.
- **UI:** conflict banner, conflict list, side-by-side compare, resolution actions.
- **Dependencies:** HIS-030, HIS-047, HIS-021.
- **Acceptance:**
  - [ ] A same-field page edit produces one conflict copy with both versions.
  - [ ] A short field conflict resolves by clock and logs the loser.
  - [ ] Conflict copies are excluded from search until resolved.
  - [ ] Open conflicts never block other merges.
- **Test plan:** two-device merge tests per type; search exclusion test; UI compare test.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (conflict handling described, dated).
- **Baseline:** [~] The loser is no longer discarded silently. Every last-write-wins decision where two devices held different content writes a `sync_merge_conflicts` row (`packages/db/src/schema.ts:4941`) through `recordMergeConflicts` (`packages/db/src/sync-report.ts:150`), and the merge itself is recorded as a report (`recordMergeReport`, `:78`). The row is metadata only: the table, which side won, the differing column names and both timestamps, never values. [ ] Missing: showing the conflict to the user with both values and a choice, and conflict copies.
- **Arabic and RTL:** The compare view shows each version in its own direction and mirrors panes under RTL.

### HIS-041 Cards and review history merge by union

- **Parent / sub-features:** parent HIS-030, children HIS-041.1
- **What it does:** Guarantees that a review is an event: two devices reviewing the same card offline both count, and the schedule recomputes from the combined log.
- **Rules and edge cases:**
  1. `revlog` rows union-merge and are never overwritten, matching the append-only set in `sync.ts`.
  2. After a merge, affected cards replay their combined review history through `rescheduleCardHistory` to reach the exact FSRS state, as the sync header states.
  3. A duplicate review (same card, same timestamp, same grade, same device) is deduplicated by natural key, so a retried push does not double count.
  4. A review made on a card that was deleted on another device is kept in the log and reported in the merge result, so statistics do not silently shrink.
  5. Card content conflicts (front or back text edited on two devices) follow HIS-040 and produce a conflict copy of the card, not of the review log.
  6. The merge result reports `rescheduledCards`, and a test asserts the count matches the number of cards with new log rows.
- **Data:** existing `revlog`, `revlog_undos`, `cards`; no new tables.
- **API and events:** merge result fields already exist; add `reviewsDeduped`.
- **UI:** a line in the sync detail: "N cards rescheduled from combined reviews".
- **Dependencies:** HIS-030, HIS-040, LRN area FSRS rules.
- **Acceptance:**
  - [ ] Two offline reviews of one card both survive and the schedule matches a replay of the union.
  - [ ] A retried push does not double count.
  - [ ] Reviews of a deleted card are reported, not dropped.
  - [ ] `rescheduledCards` matches the affected card count in a test.
- **Test plan:** unit test with a hand-built two-device log; dedupe test; replay equality test.
- **Sources:** repo `packages/db/src/sync.ts` guarantees 1 and 2.
- **Baseline:** [x] Union merge and FSRS replay exist in `sync.ts`. [~] No dedupe test, no deleted-card reporting.
- **Arabic and RTL:** No direction-specific behavior in the merge. Card text in conflict copies keeps its direction.

### HIS-042 Settings merge per key

- **Parent / sub-features:** parent HIS-030, children HIS-042.1
- **What it does:** Merges the settings JSON per key rather than as one blob, so changing the theme on a phone does not erase a reminder setting from a laptop.
- **Rules and edge cases:**
  1. `user_settings` JSON is merged key by key, with last-write-wins per key and the loser recorded in the conflict log.
  2. Device-local keys are excluded entirely: AI key, AI headers, sync config, device identity.
  3. Array-valued settings merge by union when the values are sets (muted pages, pinned decks) and by clock when order matters (sidebar order).
  4. A settings key that no longer exists in this build is preserved in the payload but ignored, so an older device does not lose it.
  5. Notification prefs merge per event type per channel, not as a whole object.
  6. A merge that changes a setting the user is currently editing shows no banner; the value updates and the field states "changed on another device" for 10 seconds.
- **Data:** no new tables; `user_settings` JSON.
- **API and events:** merge result gains `settingsMerged`.
- **UI:** transient field notice.
- **Dependencies:** HIS-030, HIS-040.
- **Acceptance:**
  - [ ] Changing different keys on two devices keeps both.
  - [ ] Device-local keys never appear in an outgoing payload, checked by a payload test.
  - [ ] Set-valued settings union without duplicates.
  - [ ] An unknown key survives a round trip.
- **Test plan:** merge unit tests per value type; payload exclusion test; UI notice check.
- **Sources:** repo `backup.ts` device-local list and `AI_ENDPOINT_COLUMNS`.
- **Baseline:** [~] `user_settings` is one JSON blob merged as a row today, so whole-blob last-write-wins applies. Device-local exclusions exist.
- **Arabic and RTL:** No direction-specific behavior.

### HIS-043 Deleted elsewhere, edited here

- **Parent / sub-features:** parent HIS-030, children HIS-043.1
- **What it does:** Resolves the specific case where one device deletes a row while another edits it, with one rule and a visible outcome.
- **Rules and edge cases:**
  1. If the edit is newer than the tombstone, the row is restored with the edit and marked restored in the activity log (HIS-002).
  2. If the tombstone is newer, the row stays deleted and the edit is kept in the conflict log with the discarded values.
  3. A restore does not clear the tombstone; it writes a restore marker with a later timestamp.
  4. For pages, the restore brings back the page and its blocks as edited, and the page shows "restored after a delete on another device".
  5. For cards, a restored card keeps its review log and scheduling, and the merge reports it as restored.
  6. A user who deleted on purpose can delete again, and the second tombstone wins.
- **Data:** `sync_tombstones` and restore markers from HIS-002.
- **API and events:** merge result gains `restoredAfterDelete`.
- **UI:** restored banner on the page, conflict log entry for the discarded case.
- **Dependencies:** HIS-002, HIS-040.
- **Acceptance:**
  - [ ] Newer edit restores and says so.
  - [ ] Newer tombstone deletes and logs the discarded edit.
  - [ ] Restored card keeps its scheduling.
  - [ ] A second delete wins.
- **Test plan:** three merge tests with controlled timestamps; card scheduling assertion.
- **Sources:** repo `sync.ts` tombstone handling.
- **Baseline:** [~] Tombstones delete rows in `mergeBackup`. No restore-after-edit path, no conflict log.
- **Arabic and RTL:** The restored banner is translated.

### HIS-044 Payload versioning and migration

- **Parent / sub-features:** parent HIS-030, children HIS-044.1
- **What it does:** Keeps old and new builds able to read each other's sync payloads, and refuses clearly when they cannot.
- **Rules and edge cases:**
  1. The envelope carries `BACKUP_VERSION`, currently 1, and every payload states it.
  2. A reader accepts its own version and any older version through a migration chain; an older reader that meets a newer version refuses with `unsupported_version` and leaves the remote copy untouched.
  3. Adding a table bumps the version; adding a nullable column does not.
  4. A renamed or removed column bumps the version and ships a migration that maps old names.
  5. Every migration step is tested with a fixture payload from the previous version.
  6. The remote copy keeps the last 3 payload revisions when the provider supports revisions; the app never overwrites the only copy with a payload it could not read.
- **Data:** `BACKUP_VERSION` in `packages/db/src/backup.ts`; fixtures under `packages/db/tests/fixtures/backup/`.
- **API and events:** `unsupported_version` from HIS-037.
- **UI:** update prompt when the remote is newer.
- **Dependencies:** HIS-037, HIS-050.
- **Acceptance:**
  - [ ] A version 1 payload restores in the current build through the chain.
  - [ ] An older build refuses a newer payload without overwriting it.
  - [ ] A fixture exists per previous version.
- **Test plan:** fixture restore tests; two-build simulation test.
- **Sources:** repo `backup.ts` version constant and `normalizeBackupValue`.
- **Baseline:** [~] `BACKUP_VERSION = 1` exists. No migration chain, no fixtures, no refusal path.
- **Arabic and RTL:** The update prompt is translated.

### HIS-045 Payload size and chunking

- **Parent / sub-features:** parent HIS-030, children HIS-045.1
- **What it does:** Keeps the sync payload inside provider limits and inside the app's own 64 MB body cap, with a stated behavior when it does not fit.
- **Rules and edge cases:**
  1. The backup route already enforces 64 MiB by counting streamed bytes, not by trusting `Content-Length`; sync reuses that reader.
  2. Assets are referenced by hash and uploaded separately when the provider supports file uploads; the payload carries references, not bytes, by default.
  3. When the payload exceeds the provider's limit, the app excludes assets first, then history snapshots beyond retention, and reports exactly what it excluded.
  4. Chunking by table is allowed only when every chunk is independently mergeable; a chunk that breaks a foreign key chain is refused.
  5. A chunked sync reports progress per chunk and resumes from the last uploaded chunk after a failure.
  6. The sync page shows the current payload size and the provider limit as returned, with the headroom.
- **Data:** none new; `sync_status` gains `last_payload_bytes`.
- **API and events:** none new.
- **UI:** size and headroom line, exclusion report.
- **Dependencies:** HIS-037, HIS-038, `apps/web/src/server/handlers/backup/bounded-json.ts`.
- **Acceptance:**
  - [ ] A payload over the provider limit excludes assets first and says so.
  - [ ] A chunk that breaks a foreign key chain is refused, not sent.
  - [ ] Resume continues from the last chunk.
- **Test plan:** size fixture tests; chunk integrity test; resume test.
- **Sources:** repo `bounded-json.ts` for the byte-counting rule.
- **Baseline:** [~] The 64 MiB body cap exists on the backup route. No provider limit handling, no chunking.
- **Arabic and RTL:** Sizes use locale formatting.

### HIS-046 Integrity checks and repair

- **Parent / sub-features:** parent HIS-030, children HIS-046.1
- **What it does:** Detects a truncated or tampered remote payload before it touches local data, and repairs a local database that fails its own checks.
- **Rules and edge cases:**
  1. Every payload carries a checksum over its canonical JSON, verified before parsing into rows.
  2. An encrypted envelope must decrypt and pass authentication (AES-256-GCM tag), and a tag failure is `corrupt_remote`, never a partial apply.
  3. The merge runs inside one transaction, so a failure at row 4,000 leaves the database unchanged.
  4. A local integrity check (`PRAGMA integrity_check` plus foreign key check) runs on app start once per day and after any crash flag.
  5. A failing local check offers a repair from the newest local snapshot (HIS-070) or a fresh pull, and never auto-deletes rows.
  6. The result of the last integrity check is shown on a diagnostics page with the time.
- **Data:** `sync_status.last_integrity_check_at`; diagnostics page data.
- **API and events:** `POST /api/sync/verify`; event `sync.integrity.failed`.
- **UI:** diagnostics section with the last check and a repair action.
- **Dependencies:** HIS-030, HIS-070, HIS-024.
- **Acceptance:**
  - [ ] A mutated payload fails checksum before any row is written.
  - [ ] A failed merge leaves the database byte-identical, checked by hash.
  - [ ] A failing local check offers repair and never deletes silently.
- **Test plan:** mutation tests; transaction rollback test; integrity fixture.
- **Sources:** repo `cloud-sync.ts` encryption path and `backup.ts` transaction.
- **Baseline:** [~] `mergeBackup` runs in one transaction and encryption is authenticated. No payload checksum, no integrity schedule.
- **Arabic and RTL:** Diagnostics text is translated.

### HIS-047 Conflict log

- **Parent / sub-features:** parent HIS-040, children HIS-047.1
- **What it does:** A list of every value the merge discarded, with both values, both devices and the time, so nothing is lost invisibly even when the winner is obvious.
- **Rules and edge cases:**
  1. An entry stores table, record key, field, winner value, loser value, devices and timestamps.
  2. Short field conflicts log automatically; page and note conflicts log and also create a conflict copy (HIS-040 rule 3).
  3. The log is filterable by table, field, device and date, and paginates at 50.
  4. Entries are retained for 30 days (proposal) and purge with the trash sweep.
  5. A logged loser can be restored into the field with one action, which writes a new value and a new activity entry.
  6. The log never contains file bytes; a binary conflict logs the asset hashes and sizes.
  7. The log is local and never synced, because each device sees its own merges; the UI says so.
- **Data:** `sync_conflict_log(id, table, record_key, field, winner_json, loser_json, winner_device, loser_device, detected_at)`.
- **API and events:** `GET /api/sync/conflicts/log`, `POST /api/sync/conflicts/log/:id/restore`.
- **UI:** conflict log page, filters, restore action.
- **Dependencies:** HIS-040, HIS-029.
- **Acceptance:**
  - [ ] Every discarded short value produces one log entry.
  - [ ] Restoring a loser writes a new value and an activity entry.
  - [ ] Binary conflicts log hashes, not bytes.
  - [ ] The log is absent from the synced table set.
- **Test plan:** merge tests asserting log rows; restore test; table-set assertion.
- **Sources:** none external.
- **Baseline:** [~] A log exists, narrower than this entry: `sync_merge_conflicts` (`packages/db/src/schema.ts:4941`) stores table, winner, the differing column names and both timestamps, is device-local (in `SKIP_TABLES`), and is pruned to the newest 500 (`MERGE_CONFLICT_KEEP` in `packages/db/src/sync-report.ts:148`); `listMergeConflicts` (`:184`) reads it. [ ] Missing against the rules: both values (rule 1, deliberately not stored), the record key and field per row, filters and 50-row paging (rule 3), the 30-day purge (rule 4), restoring a loser (rule 5), and the log route.
- **Arabic and RTL:** Values render with `dir="auto"` per field.

### HIS-048 Device revocation and key rotation

- **Parent / sub-features:** parent HIS-032, children HIS-048.1
- **What it does:** Makes removing a device meaningful for encrypted sync: new content is not readable with the old passphrase, and the removed device is refused.
- **Rules and edge cases:**
  1. Revoking a device with encryption on rotates the sync passphrase and re-encrypts only future payloads; the remote history stays encrypted with the old passphrase.
  2. The rotation generates a new passphrase locally and shows it once for the user to store, since there is no server to escrow it.
  3. A revoked device's next push is refused with `auth_failed` and the app on that device says the device was removed.
  4. The remote payload is not deleted on revocation, because deleting it would destroy the only copy for the other devices.
  5. Rotation is recorded in the activity log with the device id and time.
  6. Without encryption, revocation removes the roster row only and the UI says plainly that the data was already readable.
- **Data:** `sync_configs` passphrase (device-local), device rows with `revoked_at`.
- **API and events:** revoke route from HIS-032; events `sync.key.rotated`.
- **UI:** revoke dialog with the two behaviors depending on encryption state.
- **Dependencies:** HIS-032, COL-035.
- **Acceptance:**
  - [ ] Rotation changes the passphrase and shows it once.
  - [ ] A revoked device is refused on its next push.
  - [ ] The remote payload is not deleted.
  - [ ] The unencrypted case states the truth.
- **Test plan:** integration test with two devices and encryption; unit test of the refusal; manual passphrase display check.
- **Sources:** repo `cloud-sync.ts` encryption; `../research/anytype-inventory-04-sync-encryption-api.md` (ideas only).
- **Baseline:** [~] Encryption and passphrase exist in `sync_configs`. No rotation, no revocation.
- **Arabic and RTL:** The dialog text is translated with the same force.

### HIS-049 Sync diagnostics

- **Parent / sub-features:** parent HIS-033, children HIS-049.1
- **What it does:** Gives a user or support engineer a local report of sync health without exposing content: counts per table, timings, error codes and revisions.
- **Rules and edge cases:**
  1. The report lists per table: rows sent, rows received, conflicts, tombstones applied, and duration.
  2. It includes provider name, payload size, revision ids, encryption state and key version, and the last 20 error codes with times.
  3. It never includes row content, file names or user text; a test asserts the report shape.
  4. The report can be copied as JSON and saved to a file for support.
  5. It is available offline and shows the last known values with timestamps.
  6. It is behind a settings toggle in developer options and not linked from normal screens.
- **Data:** in-memory counters per run plus `sync_status`.
- **API and events:** `GET /api/sync/diagnostics`.
- **UI:** diagnostics panel with copy and save.
- **Dependencies:** HIS-033, HIS-046.
- **Acceptance:**
  - [ ] The report contains no content fields, checked by a shape test.
  - [ ] Counts per table match a controlled two-device merge.
  - [ ] The panel is absent from normal navigation.
- **Test plan:** shape test; controlled merge test; navigation grep test.
- **Sources:** none external.
- **Baseline:** [~] The report exists. `getSyncDiagnostics` (`packages/db/src/sync-status.ts:356`) returns `SyncDiagnostics`: generated time, provider, encryption state, key version, revision, last sync time, the status view, computed pending changes, the last push with payload size and per-table counts, the last merge report, and totals of reports, failures and conflicts. Its own comment names HIS-049 and states that a shape test pins the keys, which is rule 3. It is served from `apps/web/src/server/handlers/sync/route.ts` and shown by `SyncDiagnosticsPanel.tsx`, which has copy and download actions (rule 4). [ ] Missing: rows received, tombstones applied and duration per table (rule 1), and the developer-options placement (rule 6) was not audited.
- **Arabic and RTL:** Developer text stays English.
