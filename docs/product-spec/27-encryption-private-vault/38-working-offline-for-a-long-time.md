# 27.38 Working offline for a long time

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

A vault that syncs is easy to get wrong when a device disappears for weeks and comes back. These entries cover the catch up, what survives, and what the person is told.

### ENC-370 The offline horizon

- **Parent / sub-features:** children ENC-371 (catch up), ENC-372 (queued writes), ENC-373 (keys), ENC-374 (clock), ENC-379 (limits)
- **What it does:** The vault states how long a device can stay offline and still catch up without losing its own work, and that number is 90 days.
- **Rules and edge cases:**
  - 1. Within 90 days offline, the device catches up from the sync log and keeps every local write.
  - 2. The sync log keeps every envelope for 90 days on the server, and the envelope carries what a device needs to apply it (ENC-010).
  - 3. A device offline longer than 90 days cannot apply the log from its last point, and it does a full resync instead.
  - 4. A full resync replaces the local encrypted store and keeps the local write queue, which is replayed after the resync.
  - 5. The 90 days is measured on the server clock from the last envelope the device fetched, not from its last local edit.
  - 6. The device counts its own offline days and warns the person at 60 and at 85 days that a long resync is coming.
  - 7. The horizon is a proposal until the storage cost of 90 days of envelopes is measured for a large vault.
- **Data:** a per device last fetched sequence and last fetched time on the server.
- **API and events:** the sync endpoint returns a full resync instruction instead of a log range.
- **UI:** The two warnings, with the expected resync size.
- **Repo placement:** `packages/core/src/vault/offline-horizon.ts` (new).
- **Dependencies:** ENC-010, ENC-320, ENC-371.
- **Acceptance:**
  - [ ] The 90 day horizon is stated.
  - [ ] Envelopes are kept 90 days.
  - [ ] A longer absence triggers a full resync.
  - [ ] A resync keeps the local queue and replays it.
  - [ ] The clock is the server's last fetch time.
  - [ ] Warnings at 60 and 85 days exist.
  - [ ] The horizon is marked as a proposal.
- **Test plan:** a test with a faked server clock for each boundary, a queue replay test after a resync.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/catch-up.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no offline horizon and no envelope retention rule: `packages/core/src/vault/offline-horizon.ts` is absent. The one retention constant in the tree is the access log's own window (`packages/core/src/private-vault/access-log.ts:29`, 90 days), which is not about envelopes.
- **Arabic and RTL:** The warning gives the day count in Arabic digits and names the size in the local unit.

### ENC-371 Catching up in order

- **Parent / sub-features:** parent ENC-370; children ENC-230 (conflicts)
- **What it does:** A device applies the log in order, in batches, and shows progress instead of freezing.
- **Rules and edge cases:**
  - 1. The log is applied in sequence order, one envelope at a time, and a gap stops the apply and asks the server for the missing range.
  - 2. The apply runs in batches of 200 envelopes per frame budget, so the app stays responsive.
  - 3. The progress indicator shows items applied out of the total, and the total comes from the server's sequence numbers.
  - 4. Applying never decrypts item bodies; only the envelope metadata is opened, and bodies decrypt when opened.
  - 5. A conflict found during the apply goes into the conflict list and does not stop the rest (ENC-230).
  - 6. A failed apply of one envelope is retried three times, then the envelope is marked failed and the person is told which item did not update.
  - 7. The apply is resumable: closing the app mid apply continues from the last applied sequence.
- **Data:** a last applied sequence per device, written with each batch.
- **API and events:** the sync endpoint serves a range by sequence.
- **UI:** The progress indicator and the failed item notice.
- **Repo placement:** `packages/core/src/vault/catch-up.ts` (new).
- **Dependencies:** ENC-370, ENC-230, ENC-010.
- **Acceptance:**
  - [ ] Apply is in sequence order.
  - [ ] A gap requests the missing range.
  - [ ] Batching keeps frames responsive.
  - [ ] Progress shows applied out of total.
  - [ ] No body decryption during apply.
  - [ ] Conflicts go to the list without stopping.
  - [ ] Apply is resumable.
- **Test plan:** a fixture log with a gap, a kill mid apply test, a batching test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/catch-up.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no catch-up path: `packages/core/src/vault/catch-up.ts` is absent.
- **Arabic and RTL:** The progress text puts the numbers first in Arabic order with the unit spelled out.

### ENC-372 Queued writes during a long absence

- **Parent / sub-features:** parent ENC-370
- **What it does:** Writes made offline are queued, encrypted, and replayed in order when the device reconnects, with a cap and a clear warning near it.
- **Rules and edge cases:**
  - 1. Every offline write is encrypted at the time of the write, so the queue holds ciphertext only.
  - 2. The queue keeps the last 5,000 writes or 200 MB, whichever comes first.
  - 3. At 80 percent of either cap the person sees a warning that names the remaining room.
  - 4. At the cap, new writes still save locally but the queue stops accepting new entries, and the person is told that the oldest unsent write will be dropped first if they continue.
  - 5. A dropped write is listed in a recovery view for seven days, so the person can copy the content before it goes.
  - 6. Replay is in write order and each entry is removed only after the server acknowledges its envelope.
  - 7. A replay that hits a conflict keeps both sides per the conflict rules and does not drop the local version.
- **Data:** a queue table on device with sequence, envelope bytes, and a state of queued, sent, or dropped.
- **API and events:** the sync push endpoint acknowledges per envelope.
- **UI:** The queue room indicator and the recovery view.
- **Repo placement:** `packages/core/src/vault/write-queue.ts` (new).
- **Dependencies:** ENC-362, ENC-370, ENC-230.
- **Acceptance:**
  - [ ] The queue holds ciphertext only.
  - [ ] Both caps are enforced.
  - [ ] The 80 percent warning exists.
  - [ ] Dropping is announced and ordered oldest first.
  - [ ] The recovery view lasts seven days.
  - [ ] Removal happens only after acknowledgement.
  - [ ] A conflict keeps both sides.
- **Test plan:** queue tests for both caps, a replay test with a failing acknowledgement.
- **Sources:** our design.
- **Baseline:** `[~]` a queue exists in memory only: `packages/core/src/vault/sync.ts` carries `BatchState.pending`, decides sends at `:34` and reacts to a reconnect at `:50`, and nothing persists the queue across a restart or a long absence.
- **Arabic and RTL:** The room indicator gives the number and the unit in Arabic.

### ENC-373 Keys during a long absence

- **Parent / sub-features:** parent ENC-370; children ENC-330 (compromise)
- **What it does:** A device that comes back after weeks learns about key changes before it applies anything, and a device that was revoked stays revoked.
- **Rules and edge cases:**
  - 1. The first thing a returning device fetches is the key state: the current epoch, the workspace key generation, and whether its own device id is still active.
  - 2. A device whose id was revoked during its absence cannot sync, and it is told plainly that it was removed and by whom, with the date.
  - 3. A revoked device keeps its local encrypted data readable only while its own device key is still on the device, and it is offered an export before the local store is wiped.
  - 4. A key rotation during the absence means the device must fetch the new wrapped key before applying envelopes from the new epoch.
  - 5. A device that cannot unwrap the new key, because it was not included in the wrap, is treated as removed and follows rule 2.
  - 6. The device never guesses an epoch and never applies an envelope it cannot authenticate, even if the rest of the batch would apply.
  - 7. The person is shown one screen with the outcome: caught up, removed, or needs a new sign in.
- **Data:** the device's own status on the server, and the key state endpoint.
- **API and events:** a key state endpoint and a per device status field.
- **UI:** The single outcome screen with the export option.
- **Repo placement:** `packages/core/src/vault/key-state.ts` (new).
- **Dependencies:** ENC-330, ENC-370.
- **Acceptance:**
  - [ ] Key state is fetched first.
  - [ ] A revoked device is told plainly, with who and when.
  - [ ] An export is offered before a wipe.
  - [ ] Rotation requires the new wrap first.
  - [ ] A device left out of the wrap is treated as removed.
  - [ ] No envelope is applied without authentication.
  - [ ] One outcome screen shows the result.
- **Test plan:** tests for each of the three outcomes, an epoch mismatch test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/catch-up.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no key state endpoint exists.
- **Arabic and RTL:** The outcome screen uses "تمت الإزالة" for removed, with the date written out.

### ENC-374 Time drift on a returning device

- **Parent / sub-features:** parent ENC-370; children ENC-320 (clock)
- **What it does:** A device whose clock drifted during its absence does not reject good envelopes or accept stale ones.
- **Rules and edge cases:**
  - 1. Envelope freshness is judged against the server's time from the sync response, not the device clock.
  - 2. The device records the difference between its clock and the server's, and uses the corrected time for every freshness check.
  - 3. A drift larger than five minutes shows a notice that the device clock is wrong, with the size of the drift, because a wrong clock breaks other things too.
  - 4. A drift larger than 24 hours blocks the vault until the clock is corrected, since no freshness window can be trusted.
  - 5. The correction never rewrites an envelope's own timestamp, which stays as the sender wrote it.
  - 6. A device with no network at all, coming back into an offline state, keeps its last known correction and marks times as approximate in the debug log.
  - 7. The notice never asks the person to change their timezone, only their clock.
- **Data:** a stored clock offset and a drift value in the debug log.
- **API and events:** the sync response carries the server time.
- **UI:** The drift notice with the size and a link to the platform's clock setting.
- **Repo placement:** `packages/core/src/vault/clock.ts` (new).
- **Dependencies:** ENC-320, ENC-370.
- **Acceptance:**
  - [ ] Freshness uses the server time.
  - [ ] The offset is stored and used.
  - [ ] The five minute notice exists.
  - [ ] The 24 hour block exists.
  - [ ] Envelope timestamps are never rewritten.
  - [ ] Offline devices mark times approximate.
  - [ ] The notice asks about the clock, not the timezone.
- **Test plan:** tests with a skewed fake clock at each boundary.
- **Sources:** our design.
- **Baseline:** `[~]` no clock offset handling in the vault: `packages/core/src/vault/clock.ts` is absent, and the skew helpers that exist sit outside the vault (`packages/core/src/exam-sim/timing.ts:26`, `packages/core/src/leagues/signed.ts:28`).
- **Arabic and RTL:** The drift notice gives the size in Arabic digits and the direction as earlier or later.

### ENC-375 Coming back to a much larger vault

- **Parent / sub-features:** parent ENC-370; children ENC-280 (size limits)
- **What it does:** A device that returns to a vault that grew a lot resyncs in a way that does not fill its storage or its patience.
- **Rules and edge cases:**
  - 1. The full resync reports the total encrypted size before it starts, and the person can cancel.
  - 2. If the free storage is less than twice the incoming size, the resync refuses to start and says how much space is needed.
  - 3. The resync fetches in chunks of 50 MB and writes each chunk before the next.
  - 4. Bodies are fetched on demand after the metadata resync, so the vault list is usable before every body is local.
  - 5. A cancelled resync keeps what it already wrote and continues from there next time.
  - 6. The person can choose to sync only items changed in the last 30 days, and the rest fetch when opened.
  - 7. A vault larger than the device can hold is a stated limit: the app says so and offers the web client, which streams bodies instead of storing them.
- **Data:** resync progress and a per item local presence flag.
- **API and events:** the sync endpoint serves metadata and bodies separately.
- **UI:** The size estimate, the space check, the cancel, and the 30 day option.
- **Repo placement:** `packages/core/src/vault/resync.ts` (new).
- **Dependencies:** ENC-370, ENC-280, ENC-361.
- **Acceptance:**
  - [ ] The size estimate shows before starting.
  - [ ] The space check needs twice the size.
  - [ ] Chunks are 50 MB and written before the next.
  - [ ] Bodies fetch on demand.
  - [ ] Cancel keeps written progress.
  - [ ] The 30 day option exists.
  - [ ] The too large case names the web client.
- **Test plan:** resync tests with a storage limit fixture and a cancel test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/catch-up.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no resync path exists.
- **Arabic and RTL:** The size and space figures use Arabic digits with the unit spelled out.

### ENC-376 What a long absence does to the search index

- **Parent / sub-features:** parent ENC-370; children ENC-250 (search)
- **What it does:** The encrypted search index is rebuilt from the log after a long absence, and search is honest about being incomplete until it is.
- **Rules and edge cases:**
  - 1. Index updates come from the same envelopes as the items, so the index after catch up matches the items.
  - 2. During catch up, search runs over what is applied and shows a line that results may be incomplete with the number applied.
  - 3. A full resync rebuilds the index from the fetched metadata, and the rebuild runs in the background with the same progress indicator.
  - 4. Search never returns an item that is not applied yet, because the index and the store move together.
  - 5. A rebuild that is interrupted resumes from the last indexed sequence.
  - 6. The index rebuild never decrypts bodies, so a phrase search after a long absence may return fewer results until bodies are local, and the slow pass marker says so.
  - 7. The incomplete line disappears when the applied sequence reaches the server's head.
- **Data:** the last indexed sequence per device.
- **API and events:** none.
- **UI:** The incomplete line and the rebuild progress.
- **Repo placement:** `packages/core/src/vault/search-index.ts` (new).
- **Dependencies:** ENC-250, ENC-371.
- **Acceptance:**
  - [ ] Index moves with the envelopes.
  - [ ] The incomplete line shows while catching up.
  - [ ] A resync rebuilds the index.
  - [ ] No unapplied item is returned.
  - [ ] Rebuild resumes.
  - [ ] Bodies are not decrypted for the rebuild.
  - [ ] The line clears at the head.
- **Test plan:** an index test across a gap, an interrupted rebuild test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/catch-up.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no vault search index exists, so a long absence has nothing to rebuild.
- **Arabic and RTL:** The incomplete line is one Arabic sentence with the count in Arabic digits.

### ENC-377 Long offline and shared vaults

- **Parent / sub-features:** parent ENC-370; children ENC-120 (shared vault)
- **What it does:** In a vault shared with other people, a long absence can mean the person lost access to some items while away, and the catch up respects that.
- **Rules and edge cases:**
  - 1. An item the person lost access to during the absence is removed from the local store at the catch up, and its key is not fetched.
  - 2. The removal happens before the person can open the item, so a stale copy is not readable after the catch up starts.
  - 3. A removed item leaves a line in the vault list for one session that says access ended, without the content.
  - 4. A person added to an item during the absence gets the item on catch up like any other change.
  - 5. The key rotation that follows a removal (ENC-330) means the device fetches the new wrapped key before applying later envelopes.
  - 6. A device that cannot reach the key it needs for a still permitted item shows the item locked with a retry, not an error page.
  - 7. The catch up never keeps a decrypted body of a removed item in the memory cache past the eviction rule (ENC-365).
- **Data:** per item access state in the local store.
- **API and events:** the envelope for a removal carries the item id and no content.
- **UI:** The one session line and the locked item state.
- **Repo placement:** `packages/core/src/vault/catch-up.ts` (new).
- **Dependencies:** ENC-120, ENC-330, ENC-371.
- **Acceptance:**
  - [ ] Removed items are deleted at catch up.
  - [ ] Deletion precedes opening.
  - [ ] The one session line exists without content.
  - [ ] New grants apply normally.
  - [ ] The new wrap is fetched before later envelopes.
  - [ ] A missing key shows a locked state with retry.
  - [ ] No removed body stays cached.
- **Test plan:** a fixture log with a removal and a grant, a locked state test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/catch-up.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no shared vault exists in the tree.
- **Arabic and RTL:** The access ended line is one Arabic sentence naming no content.

### ENC-378 Telling the person what happened

- **Parent / sub-features:** parent ENC-370
- **What it does:** After a long absence the person gets one summary of what changed, in plain words, before they start working.
- **Rules and edge cases:**
  - 1. The summary gives counts: items changed, items added, items removed, conflicts to resolve, and writes still queued.
  - 2. It names up to five changed items by title and says how many more there are.
  - 3. It states whether any key changed and whether the device needed a new wrap.
  - 4. It states whether the device was removed, and if so, it is the only thing on the screen.
  - 5. The summary is dismissible and appears once per catch up, not once per session.
  - 6. It never shows content from an item, only titles and counts, because a summary can be seen by someone else looking at the screen (ENC-140).
  - 7. The same summary is available later in the vault's activity view for 30 days.
- **Data:** a summary record per catch up.
- **API and events:** none.
- **UI:** The summary sheet and the activity view.
- **Repo placement:** `apps/web/src/components/vault/catch-up-summary.tsx` (new).
- **Dependencies:** ENC-371, ENC-140, ENC-372.
- **Acceptance:**
  - [ ] All five counts are shown.
  - [ ] Five titles at most, with the remainder counted.
  - [ ] Key change and wrap state are stated.
  - [ ] Removal is the only thing on screen.
  - [ ] The summary appears once per catch up.
  - [ ] No content, titles and counts only.
  - [ ] The activity view keeps it 30 days.
- **Test plan:** a copy review, a fixture test for the counts, a test for the removal case.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/catch-up.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no catch-up summary exists: `apps/web/src/components/vault/` does not exist as a directory.
- **Arabic and RTL:** The summary uses Arabic plural forms for each count band, since Arabic counts change the noun.

### ENC-379 What long offline support cannot promise

- **Parent / sub-features:** parent ENC-370
- **What it does:** The limits of the catch up are stated plainly rather than hidden behind a sync spinner.
- **Rules and edge cases:**
  - 1. A device offline beyond 90 days does a full resync, and that can take minutes on a slow connection; the app says so before it starts.
  - 2. A device whose key was rotated out of the wrap cannot recover its own copy, and the export offer covers only what is still readable on the device.
  - 3. A write dropped at the queue cap is gone after the seven day recovery view, and no server copy exists because it never left the device.
  - 4. A conflict created during the absence needs a person to resolve it; the catch up never picks a side silently.
  - 5. A device with a badly wrong clock cannot use the vault until the clock is fixed, and no support path overrides that.
  - 6. The 90 day horizon is a storage decision that can change, and a change is announced with the release that makes it.
  - 7. Nothing here weakens encryption to make catch up faster, and a conflict between speed and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The pre start notice for a long resync and the export offer.
- **Repo placement:** `packages/core/src/vault/offline-horizon.ts` (new).
- **Dependencies:** ENC-370, ENC-372, ENC-373, ENC-374.
- **Acceptance:**
  - [ ] The resync duration is stated before it starts.
  - [ ] A device left out of the wrap cannot recover.
  - [ ] The dropped write limit is stated.
  - [ ] Conflicts always need a person.
  - [ ] A wrong clock blocks with no override.
  - [ ] A horizon change is announced with its release.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, tests for the block and the export offer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no long-absence support is shipped, so none is qualified.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
