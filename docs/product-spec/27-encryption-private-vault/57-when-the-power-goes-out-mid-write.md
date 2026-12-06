# 27.57 When the power goes out mid write

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/link-index/recovery.ts` exists and the import graph reaches it; `packages/core/tests/index-recovery.test.ts` imports it; not driven in a browser.

A device can die between two writes. These entries say how the local store stays readable, what a torn write leaves behind, and how the vault repairs itself.

### ENC-560 Every local write goes through a journal

- **Parent / sub-features:** children ENC-561 (torn writes), ENC-564 (repair), ENC-569 (limits)
- **What it does:** A write is recorded in a journal before it is applied, and the store is readable after any interruption.
- **Rules and edge cases:**
  - 1. The journal record holds the item id, the new ciphertext hash, the new version number, and the previous version number.
  - 2. The record is written and flushed before the item row is updated, and the flush is awaited rather than assumed.
  - 3. After the row update, the journal record is marked done in a second flush, and the record is trimmed on the next start.
  - 4. The store opens with a journal check before any item is served, and an unfinished record is either applied or discarded by the rule in ENC-561.
  - 5. The journal is per store, not per item, so writes are ordered.
  - 6. A test simulates a stop between each of the three steps and asserts the store opens readable every time.
  - 7. The journal record contains no plaintext and no key material, only hashes and version numbers.
- **Data:** the journal records.
- **API and events:** none.
- **UI:** None; this is a storage rule.
- **Repo placement:** `packages/core/src/vault/journal.ts` (new).
- **Dependencies:** ENC-110, ENC-561, ENC-564.
- **Acceptance:**
  - [ ] The record has four fields.
  - [ ] The flush precedes the row update.
  - [ ] The done mark is a second flush.
  - [ ] The journal is checked before serving.
  - [ ] The journal is per store.
  - [ ] The stop between steps test exists.
  - [ ] No plaintext in the journal.
- **Test plan:** a three point interruption test, a journal field test, a flush order test.
- **Sources:** our design.
- **Baseline:** `[~]` the store has a journal at the SQLite level and no application journal table: `journal_mode = WAL` at `packages/db/src/index.ts:288` with `wal_autocheckpoint` at `:292`, and `packages/core/src/vault/` has no `journal.ts`. The table count in the line this replaces was stale: `packages/db/src/schema.ts` declared 409 tables at this head's base (`4bf34c71b8`), not 136, and main declares 412 now that `authoringLog`, `tutorBlocks` and `tutorStops` have landed.
- **Arabic and RTL:** Not applicable to the journal; any recovery message is Arabic.

### ENC-561 A half written item

- **Parent / sub-features:** parent ENC-560
- **What it does:** A torn write leaves either the old version or the new one, and never a mixture that decrypts to garbage.
- **Rules and edge cases:**
  - 1. The new ciphertext is written to a temporary blob first and renamed into place only after its hash matches.
  - 2. The row update points at the new blob, so a stop before the rename leaves the old blob referenced and the item readable.
  - 3. A stop after the rename but before the row update leaves an orphan blob, which the repair sweep deletes.
  - 4. A stop after the row update leaves a journal record marked unfinished, which is applied because the blob hash matches.
  - 5. The rule is: apply when the referenced blob exists and its hash matches, discard otherwise, and never partially apply.
  - 6. A test covers each stop point and asserts that a decrypt of the item succeeds and returns one complete version.
  - 7. A hash mismatch on a referenced blob is treated as corruption and routed to ENC-470.
- **Data:** the temporary blob and its hash.
- **API and events:** none.
- **UI:** None.
- **Repo placement:** `packages/core/src/vault/journal.ts` (new).
- **Dependencies:** ENC-560, ENC-470, ENC-564.
- **Acceptance:**
  - [ ] Blobs are renamed after a hash match.
  - [ ] A pre rename stop keeps the old blob.
  - [ ] An orphan blob is swept.
  - [ ] A post update stop is applied.
  - [ ] The apply or discard rule is stated.
  - [ ] The stop point test exists.
  - [ ] A hash mismatch routes to ENC-470.
- **Test plan:** a stop point test matrix, an orphan sweep test, a mismatch test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/crash-journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built at the vault level: what exists is the store's write ahead log (`journal_mode = WAL` at `packages/db/src/index.ts:288`) and a `BEGIN IMMEDIATE` transaction per migration (`packages/db/src/migrations/runner.ts:111`), which make one transaction atomic. Nothing covers an item write that spans several statements, and nothing states which of the two versions a torn item write leaves.
- **Arabic and RTL:** Not applicable.

### ENC-562 A write that was interrupted and then superseded

- **Parent / sub-features:** parent ENC-560; children ENC-230
- **What it does:** An interrupted write does not win over a newer write from another device, and the conflict rules decide.
- **Rules and edge cases:**
  - 1. The interrupted write carries its version number, and a newer remote version supersedes it.
  - 2. On the next start, the journal record is applied locally first, then the sync compares versions and the normal conflict path runs.
  - 3. The local application is not treated as a successful sync, so the item is still pending upload.
  - 4. A superseded local write is kept as a conflict copy rather than discarded, per ENC-230.
  - 5. A test asserts that a newer remote version wins and the local write survives as a copy.
  - 6. The journal record is not retried after the conflict is resolved, and the repair sweep clears it.
  - 7. The version numbers in the journal are compared with the stored ones before applying, and a mismatch means discard.
- **Data:** none new.
- **API and events:** none.
- **UI:** The conflict copy as any other.
- **Repo placement:** `packages/core/src/vault/journal.ts` (new).
- **Dependencies:** ENC-230, ENC-560, ENC-371.
- **Acceptance:**
  - [ ] The version number travels with the record.
  - [ ] Local apply precedes the sync comparison.
  - [ ] Local apply is not a sync.
  - [ ] A superseded write becomes a conflict copy.
  - [ ] The newer remote wins test exists.
  - [ ] No retry after resolution.
  - [ ] A version mismatch discards.
- **Test plan:** a supersede test, a conflict copy test, a mismatch discard test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/crash-journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no journal exists to supersede. The nearest conflict handling is the LAN merge adapter (`packages/core/src/local-sync/merge-adapter.ts`) and the upload batching in `packages/core/src/vault/sync.ts` (`shouldSendBatch` at `:34`), and neither resolves an interrupted write against a newer one from another device.
- **Arabic and RTL:** The conflict copy label is Arabic.

### ENC-563 A crash during the key ceremony

- **Parent / sub-features:** parent ENC-560; children ENC-110
- **What it does:** A crash mid ceremony leaves either no key or a complete key, and never a half enrolled device.
- **Rules and edge cases:**
  - 1. The ceremony writes the wrapped key and the device record in one transaction, and a failure leaves neither.
  - 2. The device is announced to the service only after the local transaction commits, so a crash before that leaves an unannounced device.
  - 3. An unannounced device is invisible in the device list and its key is discarded on the next start.
  - 4. A crash after the announcement but before the first sync leaves a device with a key and no content, which the next start repairs by fetching.
  - 5. A test covers a crash at each of the three points and asserts that no state has a key without a record.
  - 6. The person is asked to run the ceremony again after a crash, with one message and no partial state to clean up.
  - 7. The ceremony never writes a key it has not verified against the stored check value.
- **Data:** the ceremony transaction.
- **API and events:** the device announce call.
- **UI:** The one message on retry.
- **Repo placement:** `packages/core/src/vault/journal.ts` (new).
- **Dependencies:** ENC-110, ENC-560, ENC-501.
- **Acceptance:**
  - [ ] One transaction for key and record.
  - [ ] Announcement follows the commit.
  - [ ] An unannounced device is discarded.
  - [ ] A post announce crash repairs by fetching.
  - [ ] The three point test exists.
  - [ ] The retry message is shown.
  - [ ] The key is verified before writing.
- **Test plan:** a crash point test matrix, a retry test, a verify test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/crash-journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: the key ceremony writes a ring through `createKeyRing` at `packages/core/src/private-vault/key-ring.ts:199` and nothing journals the steps, so a crash mid ceremony leaves whatever the caller had written and no record of where it stopped.
- **Arabic and RTL:** The retry message is one Arabic sentence.

### ENC-564 The repair sweep

- **Parent / sub-features:** parent ENC-560
- **What it does:** A start up sweep removes orphans, applies finished journals, and reports what it did in a count rather than in a log a person must read.
- **Rules and edge cases:**
  - 1. The sweep runs on start before the store is served, and it has a 2 second budget.
  - 2. It applies unfinished journal records whose blob hash matches, and discards the rest.
  - 3. It deletes orphan blobs older than one hour, so a write in flight from another process is not deleted.
  - 4. It reports one summary line with counts of applied, discarded, and deleted.
  - 5. It never deletes a blob referenced by any row, and the reference check runs in the same transaction as the delete.
  - 6. A test asserts that the sweep is idempotent and that a second run reports zero changes.
  - 7. When the budget is exceeded the sweep stops at a record boundary and continues on the next start.
- **Data:** the sweep summary.
- **API and events:** none.
- **UI:** The summary line in the diagnostics view.
- **Repo placement:** `packages/core/src/vault/repair.ts` (new).
- **Dependencies:** ENC-560, ENC-561, ENC-470.
- **Acceptance:**
  - [ ] The sweep runs before serving.
  - [ ] The 2 second budget applies.
  - [ ] Hash matched records are applied.
  - [ ] Orphans older than an hour are deleted.
  - [ ] One summary line with three counts.
  - [ ] No referenced blob is deleted, tested.
  - [ ] The sweep is idempotent.
- **Test plan:** a sweep test per case, an idempotence test, a budget test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/crash-journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built for the vault: there is no `packages/core/src/vault/repair.ts`. The nearest sweep is the page index recovery in `packages/core/src/link-index/recovery.ts` (`QUARANTINE_DAYS` 30 at `:65`, `planRepair` at `:130`), which repairs the index and not the vault.
- **Arabic and RTL:** The summary line is Arabic with counts in Arabic digits.

### ENC-565 A write interrupted during a sync upload

- **Parent / sub-features:** parent ENC-560; children ENC-371
- **What it does:** An interrupted upload is retried or abandoned by the service's own idempotency key, so a partial upload never lands.
- **Rules and edge cases:**
  - 1. Each upload carries an idempotency key derived from the item id and the version number.
  - 2. The service stores a partial upload under that key and completes it on a retry with the same key.
  - 3. A retry with the same key and different bytes is refused, which catches a client bug.
  - 4. An abandoned partial upload expires after 24 hours and is deleted, and the item stays pending locally.
  - 5. A test asserts that a partial upload never becomes visible to another device.
  - 6. The client keeps the idempotency key with the pending write, so a restart can retry with the same key.
  - 7. The key is a hash, so it carries no plaintext.
- **Data:** the idempotency key per pending write.
- **API and events:** the upload call.
- **UI:** The pending state as any other.
- **Repo placement:** `packages/core/src/vault/upload.ts` (new).
- **Dependencies:** ENC-371, ENC-560, ENC-562.
- **Acceptance:**
  - [ ] The key is derived from id and version.
  - [ ] A partial upload completes on retry.
  - [ ] Same key with different bytes is refused.
  - [ ] Abandoned uploads expire in 24 hours.
  - [ ] The invisible partial test exists.
  - [ ] The key survives a restart.
  - [ ] The key is a hash.
- **Test plan:** a retry test, a mismatched bytes test, an expiry test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/crash-journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no idempotency key on an upload. `packages/core/src/vault/sync.ts` batches requests (`shouldSendBatch` at `:34`) and carries no key a service could use to drop a duplicate, so a retried partial upload has nothing to deduplicate it.
- **Arabic and RTL:** Not applicable.

### ENC-566 What the person sees after a crash

- **Parent / sub-features:** parent ENC-560; children ENC-421
- **What it does:** A crash produces one message about what was saved and what was not, and never a stack trace or a partial item.
- **Rules and edge cases:**
  - 1. The message says the app closed unexpectedly and that the vault is being checked, in one sentence.
  - 2. It names the count of writes that were completed and the count that were not, from the sweep summary.
  - 3. A write that was not completed is offered as a draft recovery where the content is available (ENC-372).
  - 4. The message never shows a file path, an error code, or a stack trace.
  - 5. The message appears once per crash, keyed by the crash marker, and not on every start.
  - 6. A test asserts that a clean start shows no message.
  - 7. The person can dismiss the message and the drafts stay available in the item list.
- **Data:** the crash marker and the sweep summary.
- **API and events:** none.
- **UI:** The one message.
- **Repo placement:** `apps/web/src/components/vault/crash-recovery.tsx` (new).
- **Dependencies:** ENC-560, ENC-564, ENC-372.
- **Acceptance:**
  - [ ] The one sentence is shown.
  - [ ] Two counts are shown.
  - [ ] Draft recovery is offered.
  - [ ] No paths, codes or traces.
  - [ ] Once per crash.
  - [ ] The clean start test exists.
  - [ ] Dismissing keeps the drafts.
- **Test plan:** a message test, a clean start test, a dismiss test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/crash-journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: there is no `apps/web/src/components/vault/crash-recovery.tsx` and no crash message, so a crash produces whatever the platform shows.
- **Arabic and RTL:** The message is Arabic with counts in Arabic digits.

### ENC-567 A crash while the vault is locked

- **Parent / sub-features:** parent ENC-560; children ENC-050
- **What it does:** A crash while locked changes nothing, and the store opens locked with no repair needed beyond the sweep.
- **Rules and edge cases:**
  - 1. The sweep runs without a key, because it only reads hashes and version numbers.
  - 2. No repair step needs to decrypt anything, and a sweep that would need a key is refused.
  - 3. The store opens locked and the person unlocks as usual.
  - 4. A test asserts that the sweep completes with no key present.
  - 5. The crash message is not shown while locked, because the person has not asked to see content yet, and it appears after unlock.
  - 6. The crash marker is written before any content is served, so a crash during the sweep is detected on the next start.
  - 7. A crash during the sweep leaves the store readable and the sweep resumes at the next start (ENC-564).
- **Data:** the crash marker.
- **API and events:** none.
- **UI:** The message after unlock.
- **Repo placement:** `packages/core/src/vault/repair.ts` (new).
- **Dependencies:** ENC-050, ENC-560, ENC-564.
- **Acceptance:**
  - [ ] The sweep needs no key.
  - [ ] No repair decrypts.
  - [ ] The store opens locked.
  - [ ] The no key sweep test exists.
  - [ ] The message waits for unlock.
  - [ ] The marker precedes serving.
  - [ ] A sweep crash resumes.
- **Test plan:** a no key sweep test, a marker test, a resume test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/crash-journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: the vault can open locked (`packages/core/src/private-vault/relock.ts`, 87 lines, and the key ring), and nothing states what a crash while locked leaves or that no repair is needed beyond a sweep, because there is no sweep.
- **Arabic and RTL:** The message is Arabic.

### ENC-568 The same rule on every platform

- **Parent / sub-features:** parent ENC-560; children ENC-360
- **What it does:** Every client uses the same journal and sweep rules, and a platform without an atomic rename gets an equivalent that is stated.
- **Rules and edge cases:**
  - 1. The rules are written once in a shared document and implemented per client against it.
  - 2. A platform without an atomic rename uses a write then verify then delete sequence, and the difference is stated in its notes.
  - 3. The journal format is the same on every client, so a store copied between clients opens.
  - 4. The sweep budget is the same 2 seconds everywhere, and a slower platform reports the overrun rather than extending it.
  - 5. A test suite runs the same interruption scenarios on each client.
  - 6. A client that cannot meet a rule is listed in the parity table with the gap, and the gap is stated in the help.
  - 7. The parity table is checked when a client is released, not only when the rules change.
- **Data:** none new.
- **API and events:** none.
- **UI:** The parity gap line in the help where one exists.
- **Repo placement:** `packages/core/src/vault/journal.ts` (new).
- **Dependencies:** ENC-360, ENC-560, ENC-564.
- **Acceptance:**
  - [ ] Rules are written once.
  - [ ] A non atomic rename platform has a stated equivalent.
  - [ ] The journal format is shared.
  - [ ] The budget is shared.
  - [ ] The scenario suite runs per client.
  - [ ] Gaps appear in the parity table.
  - [ ] The table is checked at release.
- **Test plan:** a cross client scenario suite, a parity table check.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/crash-journal.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no shared journal rules exist, because there is no journal. The nearest cross platform agreement is the LAN wire version in `packages/core/src/local-sync/protocol-version.ts` (154 lines), which is a protocol version and not a write rule.
- **Arabic and RTL:** The parity gap line is Arabic.

### ENC-569 What crash safety cannot promise

- **Parent / sub-features:** parent ENC-560
- **What it does:** The limits are stated, because a journal sounds like it makes every write durable.
- **Rules and edge cases:**
  - 1. It cannot recover content the person never typed into a field, since nothing was written.
  - 2. It cannot guarantee durability on a device whose storage lies about its flush, and some cheap storage does.
  - 3. It cannot recover a write that was discarded by the version rule in ENC-562, though the conflict copy covers most of that ground.
  - 4. It cannot protect a store that is physically damaged, which is the corruption path (ENC-470).
  - 5. It cannot make the sweep instant on a large store, and a stop mid sweep delays the next start by up to the budget.
  - 6. It cannot undo a repair, and the sweep deletes orphans by design.
  - 7. Nothing here weakens encryption, and a conflict between a faster start and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the vault help.
- **Repo placement:** `packages/core/src/vault/journal.ts` (new).
- **Dependencies:** ENC-560, ENC-562, ENC-564.
- **Acceptance:**
  - [ ] The untyped content limit is stated.
  - [ ] The lying storage limit is stated.
  - [ ] The discarded write limit is stated.
  - [ ] The damaged store limit is stated.
  - [ ] The sweep time limit is stated.
  - [ ] The no undo limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no limits text for crash safety.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
