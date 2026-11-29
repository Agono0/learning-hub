# 17.41 Offline capture storage

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover local capture storage, quotas, conflict rules and cleanup. Core capture is 17.1 to 17.16.

### OFL-001 Local capture store
- **Parent / sub-features:** OFL-000 offline capture. Children OFL-002 to OFL-008.
- **What it does:** Captures are written to local storage first, then synced.
- **Rules and edge cases:**
  1. Write before upload.
  2. Each capture has a local id.
  3. States: local, uploading, synced, failed.
  4. State shown in text.
  5. Survives app restart.
  6. Verified sync layer is in packages/db sync (see baseline).
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/store.ts` (new), tests `packages/core/tests/store.test.ts` (new)
- **Dependencies:** FDV-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-002 Storage quota and warnings
- **Parent / sub-features:** OFL-001.
- **What it does:** The app tracks capture storage and warns at 80 percent of the quota.
- **Rules and edge cases:**
  1. Quota read from the platform where possible.
  2. Warning text names the size.
  3. Large media offered for upload first.
  4. Never deletes unsynced items.
  5. Settings show usage.
  6. Number is proposal.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/quota.ts` (new), tests `packages/core/tests/quota.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-003 Upload order and retry
- **Parent / sub-features:** OFL-001.
- **What it does:** Uploads go oldest first with small items before large media.
- **Rules and edge cases:**
  1. Backoff with jitter.
  2. Wi Fi only option for media.
  3. Pause and resume.
  4. Per item retry count.
  5. Permanent failure after rules and listed.
  6. Progress text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/order.ts` (new), tests `packages/core/tests/order.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-004 Duplicate detection on retry
- **Parent / sub-features:** OFL-001.
- **What it does:** A retried capture never creates a second record. Sync already collapses exact duplicates in `quick_captures`; this entry adds a client id so a retried upload is idempotent before sync runs.
- **Rules and edge cases:**
  1. Verified: `quick_captures` is in `EXACT_DEDUPE_TABLES` in `packages/db/src/sync.ts`, meaning rows identical in every non id column are collapsed during merge.
  2. That is not enough on its own: two real captures of the same text on different days differ by time, but an upload retry after a lost response has the same body, so the server must recognize it.
  3. Each capture gets a `client_id` (ULID) when created on the device. The server keeps a unique index on `(user_scope, client_id)` and returns the existing row on a repeat.
  4. The idempotency record lives at least 30 days (proposal).
  5. Media is uploaded in chunks of 1 MB (proposal) with a final SHA-256 check; a repeated chunk with the same index and hash is accepted as a no op.
  6. If the final hash differs from the declared hash, the upload is rejected with `hash_mismatch` and the item stays local as failed.
  7. Delete is not undone by sync: deletions write a tombstone with the natural key (`pendingTombstone`, verified), so a deleted capture does not come back from a second device.
- **Data:** `quick_captures.client_id` text unique (migration `082` placeholder), `capture_media(capture_id, chunk_idx, sha256, bytes)`.
- **API and events:** `POST /api/capture` with `client_id` returns 200 and the existing id on repeat; `PUT /api/capture/:id/media/:idx`. Event `capture.duplicate_suppressed`.
- **UI:** No visible duplicate. The activity list marks 'already saved' for a suppressed repeat.
- **Repo placement:** `packages/core/src/offline/idem.ts` (new), tests `packages/core/tests/idem.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Posting the same `client_id` twice returns the same id and creates one row.
  - [ ] Dropping the network after the server stored the row but before the reply, then retrying, yields one row.
  - [ ] Chunk 3 sent twice is stored once.
  - [ ] A final hash that does not match is rejected and the item is marked failed.
  - [ ] A capture deleted on device A is not restored by a sync from device B.
- **Test plan:** Cases: `same_client_id_twice_one_row`, `retry_after_lost_response_one_row`, `chunk_resend_no_double_bytes`, `hash_mismatch_rejected`, `delete_tombstone_blocks_resurrection` (extends the style of `packages/db/tests/sync-delete-tombstones.test.ts`, verified file), `exact_duplicate_rows_collapse_in_merge` (quick_captures).
- **Sources:** our design
- **Baseline:** `[~]` exact duplicate collapse for `quick_captures` and deletion tombstones exist (`packages/db/src/sync.ts`, `packages/db/tests/sync-delete-tombstones.test.ts`, verified). `client_id`, chunk upload and hash check are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-005 Conflicts on edited captures
- **Parent / sub-features:** OFL-001.
- **What it does:** When the same capture is edited on two devices, sync merges it without losing text, using the existing merge result counts and natural keys, and shows a conflict list for what it cannot merge.
- **Rules and edge cases:**
  1. Verified: `mergeBackup` returns `MergeResult {tablesProcessed, inserted, updated, tombstoned, rescheduledCards}`; the conflict report extends this with `conflicts`.
  2. Append only tables (for example `revlog`, `xp_events`) never conflict because rows only add; capture events follow the same pattern.
  3. For a capture row, fields merge one by one: for each field the newer `updated_at` wins, except `body` where equal times or divergent edits keep both versions.
  4. When both bodies changed, the stored body is the newer one followed by a marker line '--- other device version ---' and the older text, and a conflict item is created.
  5. A tombstone newer than the other device's edit wins (the delete is kept); an edit newer than the tombstone restores the row and notes it.
  6. The conflict list shows device names, times and a diff by line; resolving means picking one version or editing the merged text, then clearing the marker.
  7. Conflicts older than 30 days (proposal) are kept until resolved but stop counting in the badge.
- **Data:** `capture_conflicts(capture_id, device_a, device_b, body_a, body_b, created_at, resolved_at)` (migration `083` placeholder).
- **API and events:** `GET /api/capture/conflicts`, `POST /api/capture/conflicts/:id/resolve {choice|text}`. Event `capture.conflict_created`.
- **UI:** Conflict badge, list, and a two column compare with Keep this, Keep other, Edit merged.
- **Repo placement:** `packages/core/src/offline/conflict.ts` (new), tests `packages/core/tests/conflict.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Edits to different fields on two devices both survive.
  - [ ] Edits to the body on both devices produce a merged body with the marker and one conflict item.
  - [ ] A delete newer than an edit keeps the delete.
  - [ ] An edit newer than a delete restores the capture.
  - [ ] Resolving removes the marker and the conflict.
- **Test plan:** Cases: `different_fields_merge_clean`, `same_body_edit_creates_conflict_with_marker`, `tombstone_newer_than_edit_wins`, `edit_newer_than_tombstone_restores`, `resolve_choice_a_clears_marker`, `append_only_events_never_conflict`. Two device script using the pattern of `packages/db/tests/sync.test.ts` (verified file).
- **Sources:** our design
- **Baseline:** `[~]` merge counts, append only tables and tombstones exist (`packages/db/src/sync.ts`, verified). Field level merge for captures, conflict table and UI are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-006 Cleanup of synced local media
- **Parent / sub-features:** OFL-001.
- **What it does:** Synced media can be removed locally to free space with the cloud copy kept.
- **Rules and edge cases:**
  1. User action or auto after 30 days (proposal).
  2. Thumbnails stay.
  3. Re download on open.
  4. Offline need warns first.
  5. Never touches unsynced.
  6. Log of freed space.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/cleanup.ts` (new), tests `packages/core/tests/cleanup.test.ts` (new)
- **Dependencies:** OFL-002
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-007 Airplane mode drills
- **Parent / sub-features:** OFL-001.
- **What it does:** A test script runs capture flows with the network off and on.
- **Rules and edge cases:**
  1. Flows: text, photo, voice, share.
  2. Network toggled mid upload.
  3. Pass criteria listed.
  4. Run each release.
  5. Results stored in the repo docs.
  6. Device list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/drills.ts` (new), tests `packages/core/tests/drills.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-008 Offline capture status screen
- **Parent / sub-features:** OFL-001.
- **What it does:** One screen lists every capture still on this device with its state, why it is waiting and what the user can do, built on the outbox of SWK-002 and the error taxonomy of RTY-001.
- **Rules and edge cases:**
  1. Verified in `apps/web/public/sw.js`: non GET calls are never cached and fail to the UI; an offline API GET returns a cached copy or `503 {ok:false, error:'offline'}`; so today nothing is queued and this screen would be empty, which is the baseline.
  2. States (proposal): `queued` (waiting for network), `retrying` (attempt n of 5, next at time), `failed` (final, with reason), `uploaded` (kept 24 hours then removed from the list), `needs_edit` (validation or too large).
  3. Reason text comes from `classifyError` copy: for offline 'You're offline' and 'Showing what was already loaded. Reconnect and retry, nothing was lost.' (verified copy in `packages/core/src/errors/index.ts`); the state is shown in words, never color alone.
  4. Rows sort oldest first, matching the upload order of OFL-003; the filter chips are All, Waiting, Failed, Uploaded with counts.
  5. Retry all retries `queued` and retryable `failed` items; `needs_edit` items are skipped and counted in the result line ('Retried 5, skipped 2 that need changes').
  6. Delete local requires a confirm dialog that names the item and says whether a cloud copy exists; deleting a `queued` item (never uploaded) says 'This will be lost' and focuses Cancel.
  7. The badge on the nav item shows the count of `queued` plus `failed`, capped at '99+'; zero hides the badge; the count is also in the accessible name ('Capture status, 3 waiting').
  8. Keyboard: the list is a native list of buttons, each row has Retry and Delete as buttons in tab order, the filter chips are a toggle group, no hover only controls.
  9. Changes of state are announced politely once per batch ('2 uploaded, 1 failed'), not per item.
- **Data:** Row view `{clientId, title, state, attempts, nextAt?, reasonCode?, sizeBytes, queuedAt, hasCloudCopy}` read from `capture_outbox` (SWK-002, proposal).
- **API and events:** `listOutbox(filter)`, `retryAll()`, `deleteLocal(clientId)`; events `capture.status_opened`, `capture.retry_all {retried, skipped}`.
- **UI:** Header with count and Retry all; filter chips with counts; rows with title, state word, reason, time, Retry, Delete; empty state 'Nothing waiting. Everything is saved.'; confirm dialog for delete.
- **Repo placement:** `packages/core/src/offline/status.ts` (new), tests `packages/core/tests/status.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] With 3 queued and 2 failed items the badge says 5 and the accessible name says '5 waiting'.
  - [ ] Filter Failed shows 2 rows and announces the count.
  - [ ] Retry all with 1 needs_edit item shows 'Retried 4, skipped 1 that need changes'.
  - [ ] Deleting a queued item asks for confirmation and focuses Cancel.
  - [ ] The screen has no empty state bug: zero items shows the empty text and no badge.
  - [ ] Every row's state is a word.
- **Test plan:** Named cases (unit in `packages/core/tests/status.test.ts`, UI in `apps/web`): `badge_counts_queued_plus_failed`, `badge_caps_99_plus`, `badge_hidden_at_zero`, `filter_failed_two_rows`, `sort_oldest_first`, `retry_all_skips_needs_edit`, `retry_all_result_line`, `delete_queued_warns_lost_focus_cancel`, `uploaded_removed_after_24h` (fake clock), `state_announced_once_per_batch`, `rows_keyboard_reachable`, `empty_state_text`.
- **Sources:** `apps/web/public/sw.js` and `packages/core/src/errors/index.ts` (read); our design for the outbox.
- **Baseline:** `[ ]` no outbox or status screen exists (`apps/web/public/sw.js` queues nothing, verified); the error copy it shows exists (verified).
- **Arabic and RTL:** no direction-specific behavior.

