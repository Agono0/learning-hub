# 27.23 Sync conflicts

**Status:** reachable - `apps/web/src/server/handlers/vault/files/[id]/route.ts` exists and the import graph reaches it; `packages/core/tests/design-systems-export-meta.test.ts` imports it; not driven in a browser.

Two devices and one key means two writers. These entries fix how the vault decides what wins, and what it refuses to merge.

### ENC-220 A per-item version counter

- **Parent / sub-features:** children ENC-221 (last write), ENC-224 (copy), ENC-228 (log)
- **What it does:** Every vault item carries a monotonic counter that increases on each write, and the server rejects a write whose counter is not the next value.
- **Rules and edge cases:**
  - 1. The counter starts at 1 and increases by 1 per write, and it is part of the plaintext payload so the server cannot read it.
  - 2. The server stores a copy of the counter in a column for the compare, which means the counter is visible to the server, and the entry says so.
  - 3. A write with a counter lower than or equal to the stored one is refused with `stale_version`.
  - 4. A write with a counter more than one above the stored one is refused with `gap`, since a gap means a lost write.
  - 5. The refusing server returns the current counter so the client can reconcile without a second round trip.
  - 6. A test drives two concurrent writes and asserts exactly one succeeds.
- **Data:** `vault_items.version` (new column), counter also inside the payload.
- **API and events:** write routes accept a `version` field.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/sync.ts`, `packages/core/src/vault/write.ts`.
- **Dependencies:** ENC-128, ENC-160, ENC-078.
- **Acceptance:**
  - [ ] The counter starts at 1 and increases by 1.
  - [ ] The column is visible to the server and stated.
  - [ ] Stale writes are refused.
  - [ ] Gaps are refused.
  - [ ] The current counter is returned.
  - [ ] The concurrency test exists.
- **Test plan:** the concurrency test in CI, manual script (write from two clients).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no version counter on a vault item. `itemVersion|contentVersion|revCounter` over both trees: 9 hits, all outside the vault; the nearest is `itemVersion` in a design-system export header (`packages/core/src/design-systems/export-meta.ts:30`). Control: `version_conflict` (`packages/core/src/errors/kinds.ts:48`), the conflict kind that would carry it.
- **Arabic and RTL:** No interface text.

### ENC-221 Last write wins within one device

- **Parent / sub-features:** children ENC-221.1 (rule), ENC-221.2 (queue), ENC-221.3 (failure)
- **What it does:** Two writes from the same device are applied in order, and a failed write does not advance the counter for later writes on that device.
- **Rules and edge cases:**
  - 1. Writes are queued per item on the device and sent one at a time.
  - 2. A write that fails does not advance the local counter, so the next attempt reuses the same value.
  - 3. A write that succeeds advances the local counter and the next queued write uses the new value.
  - 4. The queue survives an app restart and is stored with item ids and payload hashes only.
  - 5. A write that fails three times shows a one-line error on the item and stops retrying until the next edit.
  - 6. A test asserts that a failure between two writes leaves the counter at the first value.
- **Data:** `vault_write_queue` (new): `item_id`, `version`, `payload_hash`, `queued_at`.
- **API and events:** none.
- **UI:** The one-line error on the item.
- **Repo placement:** `packages/core/src/vault/write.ts`.
- **Dependencies:** ENC-220, ENC-128, ENC-205.
- **Acceptance:**
  - [ ] One write at a time per item.
  - [ ] A failure does not advance the counter.
  - [ ] Success advances it.
  - [ ] The queue survives restart.
  - [ ] Three failures stop retries until the next edit.
  - [ ] The counter test exists.
- **Test plan:** the counter test in CI, manual script (go offline, edit twice, reconnect).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: last write wins is never silent - `DEFAULT_ACTION.conflict = 'offer_refresh'` (`packages/core/src/errors/kinds.ts:33`) with `keptCopy` (62). NOT BUILT: a per-device write queue.
- **Arabic and RTL:** The error line is one Arabic sentence with no code.

### ENC-222 Two devices editing one item

- **Parent / sub-features:** children ENC-222.1 (detect), ENC-222.2 (result), ENC-222.3 (notice)
- **What it does:** When the second device's write is refused as stale, the app keeps both versions and asks the person which to keep, rather than picking one.
- **Rules and edge cases:**
  - 1. The refused write is kept locally as a pending conflict with its payload intact.
  - 2. The app fetches the winning version, decrypts both, and shows them side by side with the times each was edited.
  - 3. The person chooses keep mine, keep theirs, or keep both as two items.
  - 4. Keeping both renames the losing copy with the device name and the time, and both items stay in the vault.
  - 5. Until the person chooses, the item shows the winning version with a conflict banner, and no further writes are accepted for that item.
  - 6. A test drives the flow with two fixture devices and asserts that no payload is lost in any of the three choices.
- **Data:** `vault_conflicts` (new): `item_id`, `local_payload`, `remote_version`, `detected_at`, `resolved_at`, `choice`.
- **API and events:** none.
- **UI:** The side-by-side view and three choices.
- **Repo placement:** `packages/core/src/vault/conflicts.ts` (new), `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-220, ENC-132, ENC-039.
- **Acceptance:**
  - [ ] The local payload is kept intact.
  - [ ] Both versions are decrypted for comparison.
  - [ ] Three choices.
  - [ ] Keeping both renames the copy.
  - [ ] No writes until a choice is made.
  - [ ] The no-loss test exists.
- **Test plan:** the no-loss test in CI, manual script (edit on two devices offline).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: a merge path between devices - `packages/core/src/local-sync/merge-adapter.ts`. NOT BUILT: a conflict for one vault item.
- **Arabic and RTL:** The three choices are three Arabic verbs and the banner is one sentence.

### ENC-223 Automatic merge is refused

- **Parent / sub-features:** children ENC-223.1 (rule), ENC-223.2 (reason), ENC-223.3 (fields)
- **What it does:** The vault does not merge two versions automatically, not even field by field, and the entry records why a merge is worse than a choice.
- **Rules and edge cases:**
  - 1. No automatic merge exists for any item kind, including structured kinds with named fields.
  - 2. The reason is that a merged secret can be a valid-looking but wrong credential, which is worse than a visible conflict.
  - 3. A future field-level merge would need a design that shows exactly which fields came from which version and requires confirmation.
  - 4. The conflict view shows field differences for structured kinds, as information only, and still requires a choice.
  - 5. A conflict that is left unresolved for 30 days keeps both versions in the conflict record and shows the banner until resolved.
  - 6. A test asserts that no code path writes a merged payload.
- **Data:** `vault_conflicts`.
- **API and events:** none.
- **UI:** The field difference view, informational.
- **Repo placement:** `packages/core/src/vault/conflicts.ts`, tests `packages/core/tests/no-auto-merge.test.ts` (new).
- **Dependencies:** ENC-222, ENC-034, ENC-039.
- **Acceptance:**
  - [ ] No automatic merge for any kind.
  - [ ] The reason is written.
  - [ ] A future merge needs a design and a confirmation.
  - [ ] Field differences are informational.
  - [ ] Unresolved conflicts keep both versions.
  - [ ] The no-merge test exists.
- **Test plan:** the no-merge test in CI, manual script (open a conflict on a structured item).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: automatic merge is refused at the error layer - `version_conflict` and `edited_elsewhere` (`packages/core/src/errors/kinds.ts:48`, 49) answer `'offer_refresh'` (33). NOT BUILT: the refusal for a vault item.
- **Arabic and RTL:** The informational field view uses Arabic field labels and keeps values as authored.

### ENC-224 Delete against edit

- **Parent / sub-features:** children ENC-224.1 (rule), ENC-224.2 (tombstone), ENC-224.3 (restore)
- **What it does:** A delete and an edit that cross produce a conflict the person resolves, and a tombstone does not silently win over an edit.
- **Rules and edge cases:**
  - 1. A delete writes a tombstone with its own version, and an edit whose version is older than the tombstone is refused as stale.
  - 2. The app then shows a conflict with one choice only: keep the edited version, or accept the deletion.
  - 3. Accepting the deletion removes the item and its key, per ENC-039.
  - 4. Keeping the edited version creates a new item with a new id, since the old id is tombstoned, and the entry notes the new id in the conflict record.
  - 5. A tombstone is kept for 90 days (`proposal`) so a device that returns after a month can learn the item is gone.
  - 6. A test drives delete-then-edit and edit-then-delete and asserts both produce the same conflict.
- **Data:** `vault_tombstones` (new): `item_id`, `version`, `deleted_at`.
- **API and events:** delete writes the tombstone.
- **UI:** The two-choice conflict.
- **Repo placement:** `packages/core/src/vault/conflicts.ts`.
- **Dependencies:** ENC-222, ENC-039, ENC-067.
- **Acceptance:**
  - [ ] The tombstone carries a version.
  - [ ] An older edit is refused.
  - [ ] Two choices only.
  - [ ] Accepting the deletion shreds the key.
  - [ ] Keeping the edit creates a new id.
  - [ ] The two-order test exists.
- **Test plan:** the two-order test in CI, manual script (delete on one device and edit on the other).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: tombstones exist elsewhere - `TOMBSTONE_MS` and the tombstone rules (`packages/core/src/groups/invites.ts:13`, 137, 144) and `packages/core/src/workspace/delete.ts:20`. NOT BUILT: a tombstone for a deleted vault item.
- **Arabic and RTL:** Both choices are one Arabic verb each.

### ENC-225 Clock skew between devices

- **Parent / sub-features:** children ENC-225.1 (ordering), ENC-225.2 (display), ENC-225.3 (no trust)
- **What it does:** Conflicts are ordered by the version counter, not by device clocks, and times are shown as reported with a note when the clocks disagree.
- **Rules and edge cases:**
  - 1. The counter decides which write is current, and no decision depends on a device clock.
  - 2. The times shown in the conflict view are the times each device reported, labelled as such.
  - 3. When the two reported times differ by more than 5 minutes, the view adds one line saying the device clocks disagree.
  - 4. The server time of the write is also shown, since it is the only time the service vouches for.
  - 5. A device whose clock is more than a day off is warned once at unlock, per ENC-022's skew rule.
  - 6. A test sets one device clock back an hour and asserts the counter still decides.
- **Data:** `vault_conflicts` with reported times.
- **API and events:** none.
- **UI:** The three times with labels.
- **Repo placement:** `packages/core/src/vault/conflicts.ts`.
- **Dependencies:** ENC-222, ENC-022, ENC-220.
- **Acceptance:**
  - [ ] The counter decides.
  - [ ] Reported times are labelled.
  - [ ] A 5 minute difference adds a line.
  - [ ] The server time is shown.
  - [ ] A one-day skew warns once.
  - [ ] The skew test exists.
- **Test plan:** the skew test in CI, manual script (change a device clock and edit).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: clock skew is noticed - `CLOCK_SKEW_NOTICE_MS` and `skewCausesSignOut(): false` (`packages/core/src/platform-auth/index.ts:86`, 88). NOT BUILT: skew between two devices editing one item.
- **Arabic and RTL:** Times use the app's digit style and the disagreement line is one Arabic sentence.

### ENC-226 Conflict on a binary item

- **Parent / sub-features:** children ENC-226.1 (rule), ENC-226.2 (compare), ENC-226.3 (limits)
- **What it does:** A binary item conflict offers the same three choices but compares hashes rather than pixels, since rendering two large images side by side is not a review.
- **Rules and edge cases:**
  - 1. The conflict view shows each version's size, hash prefix and reported time, and offers a download of each to compare outside the app.
  - 2. Keeping both creates two items with distinct names, per ENC-222.
  - 3. A binary item over 10 MB (`proposal`) is not previewed in the conflict view, only described.
  - 4. The download for comparison goes through the save action (ENC-193) and carries its warning.
  - 5. No thumbnail comparison is offered, since a thumbnail is not evidence of which file is correct.
  - 6. A test asserts that the conflict view for a binary item decrypts neither payload for rendering.
- **Data:** `vault_conflicts`.
- **API and events:** none.
- **UI:** The described versions with two download actions.
- **Repo placement:** `packages/core/src/vault/conflicts.ts`.
- **Dependencies:** ENC-222, ENC-193, ENC-190.
- **Acceptance:**
  - [ ] Three facts per version.
  - [ ] Two download actions.
  - [ ] Keeping both renames.
  - [ ] The 10 MB preview cap.
  - [ ] No thumbnail comparison.
  - [ ] The no-render test exists.
- **Test plan:** the no-render test in CI, manual script (conflict on an image).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no conflict path for a binary item. Nearest is the file route (`apps/web/src/server/handlers/vault/files/[id]/route.ts:56`).
- **Arabic and RTL:** Hash prefixes are Latin in a fixed-width style.

### ENC-227 Conflicts and the recovery key

- **Parent / sub-features:** children ENC-227.1 (rule), ENC-227.2 (why), ENC-227.3 (check)
- **What it does:** A recovery key change is not treated as a mergeable conflict; the newest confirmation wins and older pending changes are discarded with a notice.
- **Rules and edge cases:**
  - 1. The recovery key record carries a version like any item, and a write follows ENC-220.
  - 2. A stale recovery write is discarded rather than kept as a conflict, because two recovery keys would create two ways back and one of them would be wrong.
  - 3. The discarding device shows one line saying a newer recovery key was set on another device.
  - 4. The discarded key is never shown to the person as an option, since choosing it could lock them out later.
  - 5. The event is recorded locally on the discarding device with no key material.
  - 6. A test asserts that a stale recovery write leaves exactly one recovery record.
- **Data:** `vault_recovery.version`.
- **API and events:** none.
- **UI:** The one-line notice.
- **Repo placement:** `packages/core/src/vault/recovery.ts`.
- **Dependencies:** ENC-060, ENC-220, ENC-222.
- **Acceptance:**
  - [ ] The record carries a version.
  - [ ] Stale writes are discarded, not conflicted.
  - [ ] The notice is shown once.
  - [ ] The discarded key is never offered.
  - [ ] The local record holds no key material.
  - [ ] The single-record test exists.
- **Test plan:** the single-record test in CI, manual script (change the recovery key on two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no version on the key record. Nearest is `checkParams` (`packages/core/src/private-vault/key-ring.ts:87`) and `rotateRecoveryKey` (324).
- **Arabic and RTL:** The notice is one Arabic sentence.

### ENC-228 The conflict log

- **Parent / sub-features:** children ENC-228.1 (fields), ENC-228.2 (readers), ENC-228.3 (retention)
- **What it does:** Each conflict leaves a local record of what happened and what the person chose, so a surprising result can be explained later.
- **Rules and edge cases:**
  - 1. Fields: item id, both versions, both reported times, the server time, the choice and the resolution time.
  - 2. The record holds no decrypted payload, only hashes and metadata.
  - 3. It is readable on the support screen and included in a diagnostics bundle when the person chooses.
  - 4. It is kept locally for 90 days and then deleted.
  - 5. It is never sent to the server, since the server already knows the version numbers and nothing else is needed.
  - 6. A test asserts that the log holds no payload field.
- **Data:** `vault_conflict_log` (new, local): the fields above.
- **API and events:** none.
- **UI:** The support screen section.
- **Repo placement:** `packages/core/src/vault/conflicts.ts`, `apps/web/src/app/(settings)/support/`.
- **Dependencies:** ENC-222, ENC-141, ENC-109.
- **Acceptance:**
  - [ ] Six fields.
  - [ ] No decrypted payload.
  - [ ] Readable on the support screen.
  - [ ] 90 day local retention.
  - [ ] Never sent to the server.
  - [ ] The payload test exists.
- **Test plan:** the payload test in CI, manual script (resolve a conflict and read the log).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no conflict log. Nearest is `ACCESS_LOG_ACTIONS` (`packages/core/src/private-vault/access-log.ts:11`), which records item writes and no conflict.
- **Arabic and RTL:** The support section is Arabic with hashes in Latin.

### ENC-229 Conflict rules are tested before release

- **Parent / sub-features:** children ENC-229.1 (suite), ENC-229.2 (scenarios), ENC-229.3 (gate)
- **What it does:** The conflict rules have a test suite that runs every combination of two writers, and a failing scenario blocks a release.
- **Rules and edge cases:**
  - 1. Scenarios: edit-edit, edit-delete, delete-edit, delete-delete, write during a lock, write during a restore, and a write from a revoked device.
  - 2. Each scenario asserts the outcome, the counter state and the presence or absence of a conflict record.
  - 3. The suite runs against a real local database in the unit job, not a mock.
  - 4. A scenario that is not covered is listed in the entry as pending rather than assumed.
  - 5. The suite must pass before a release that changes any file in this folder.
  - 6. A test asserts that the scenario list in this entry matches the suite.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/vault-conflicts.test.ts` (new).
- **Dependencies:** ENC-220, ENC-224, ENC-227.
- **Acceptance:**
  - [ ] Seven scenarios.
  - [ ] Each asserts three things.
  - [ ] The suite uses a real database.
  - [ ] Uncovered scenarios are listed as pending.
  - [ ] The suite gates release.
  - [ ] The list-match test exists.
- **Test plan:** the suite in CI, manual script (add a scenario without a case and watch it fail).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: conflict rules are tested at the error layer - `packages/core/tests/error-kinds.test.ts` covers `version_conflict` and "a conflict says which copy was kept" (39, 74). NOT BUILT: a suite for vault item conflicts.
- **Arabic and RTL:** No interface text.
