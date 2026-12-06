# 27.54 Rotating the workspace key when someone leaves

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

Someone with the workspace key loses access. These entries say when the key is rotated, what rotation does to content already written, and what it cannot do.

### ENC-530 Leaving does not rotate anything by itself

- **Parent / sub-features:** children ENC-531 (new epoch), ENC-534 (cost), ENC-539 (limits)
- **What it does:** A departure ends the person's access to the workspace, and a rotation is a separate decision with its own reasons.
- **Rules and edge cases:**
  - 1. A departure marks the person removed in the workspace, revokes their sessions bound to that workspace, and records the departure. That is the whole of it today: a personal vault key is wrapped with the person's own passphrase and recovery key, so no workspace action can un-know it, and there is no workspace key to revoke because none exists yet (ENC-290, file 30).
  - 2. Once key wraps exist, a departure also revokes the person's device key wraps for the workspace, and that revocation is the default response. Until then there is nothing to call, and this entry says so rather than describing a protection that is not there.
  - 3. A rotation is triggered by one of three stated reasons: the person held the workspace key, the workspace policy requires rotation on departure, or an owner asks for it.
  - 4. The departure event records whether a rotation was triggered and which reason applied. This needs the workspace-key substrate: the record is written by that head, and until then a departure has no rotation field to write.
  - 5. A person who never held the workspace key, such as a guest with item level access, triggers no rotation and the record says so.
  - 6. A rotation triggered by policy runs without an approval; a rotation triggered by an owner request needs a second approver (ENC-513).
  - 7. Revocation precedes rotation: when key wraps exist, the revocation happens before any rotation, so the departed person's next request fails. Today the next request fails because the session is revoked and every workspace query excludes a member row that carries a removal date.
  - 8. A test asserts that a departure without a reason leaves the epoch unchanged.
- **Data:** the departure record with the rotation reason, which arrives with the workspace-key substrate.
- **API and events:** the departure and revocation events.
- **UI:** The rotation line in the departure summary.
- **Repo placement:** `packages/core/src/vault/key-rotation.ts` (new).
- **Dependencies:** ENC-110, ENC-531, ENC-534.
- **Acceptance:**
  - [x] Removal marks the member removed and revokes their sessions in that workspace.
  - [ ] Device key wraps are revoked on departure, once key wraps exist.
  - [ ] The three reasons are the only triggers.
  - [ ] The reason is recorded.
  - [ ] A guest triggers nothing.
  - [ ] Policy rotation needs no approval and an owner request does.
  - [ ] Revocation precedes rotation.
  - [ ] The epoch unchanged test exists.
- **Test plan:** a departure test per reason, a guest departure test, an ordering test.
- **Sources:** our design.
- **Baseline:** `[~]` removal marks the member and revokes their sessions in this workspace; there is no device key, no key wrap and no rotation for it to act on.
- **Arabic and RTL:** The rotation line is one Arabic sentence.

### ENC-531 A new epoch for content written after the change

- **Parent / sub-features:** parent ENC-530
- **What it does:** A rotation starts a new epoch, and content written after it is under the new key while older content stays under the old one.
- **Rules and edge cases:**
  - 1. The workspace holds an epoch number that increments on each rotation, and every item records the epoch it was written under.
  - 2. New content is encrypted under the current epoch key, and the epoch number is stored in the item header in clear so a reader knows which key to fetch.
  - 3. The old epoch key is kept while any item or version references it (ENC-515).
  - 4. A device that has the new epoch key does not need the old one to read new content, and it fetches the old one only when it opens old content.
  - 5. The epoch number is monotonic and never reused, even after a rollback of a rotation.
  - 6. An item rewritten under the new epoch keeps its old versions under the old epoch.
  - 7. A test asserts that a reader with only the new epoch key can read new content and cannot read old content until it fetches the old key.
  - 8. The workspace key envelope carries the current epoch, and each sealed item records the epoch it was sealed under. The envelope's number is never used to describe an item.
  - 9. Rotation does not re-encrypt content already written: an item stays under the epoch it was sealed with, and the epoch key it needs is retained until no item or version references it. Re-encrypting is the separate optional job in ENC-533, not a step of the rotation.
  - 10. A rotation that fails part way leaves every item on the epoch it was already on. There is no state in which an item's header and its key disagree.
- **Data:** the epoch number and the per item epoch.
- **API and events:** the epoch change event.
- **UI:** The epoch shown in the item detail for admins.
- **Repo placement:** `packages/core/src/vault/key-rotation.ts` (new).
- **Dependencies:** ENC-530, ENC-515, ENC-110.
- **Acceptance:**
  - [ ] The epoch increments and is stored per item.
  - [ ] New content uses the current epoch.
  - [ ] Old keys are kept while referenced.
  - [ ] Old keys are fetched on demand.
  - [ ] Epoch numbers are never reused.
  - [ ] Rewrites keep old versions on the old epoch.
  - [ ] The two key reader test exists.
- **Test plan:** an epoch fixture test, a reuse test, a fetch on demand test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-rotation.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no epoch in the vault. `epoch` appears in the tree only as time values, for example `packages/core/src/focus-lock/session.ts:64`.
- **Arabic and RTL:** The epoch number stays in Latin digits.

### ENC-532 What rotation does not unread

- **Parent / sub-features:** parent ENC-530
- **What it does:** Rotation protects content written after it, and content the departed person could already read stays readable to a copy they kept.
- **Rules and edge cases:**
  - 1. A person who held the workspace key can read any content they cached before the revocation, and the product says so plainly.
  - 2. Rotation does not reach a copy of old content on a device that never connects again.
  - 3. The departure summary states which epochs the person could read and which they cannot, with the item counts per epoch.
  - 4. The person is told in one sentence that rotation limits future access and does not recall what was already read.
  - 5. The workspace can choose to re-encrypt old content under the new epoch, and that is the batch job (ENC-533), not rotation itself.
  - 6. A test asserts that a device holding the old epoch key can still decrypt an old item after the rotation, which is the honest behaviour.
  - 7. The limits repeat this point, because it is the one people get wrong.
- **Data:** per epoch item counts in the departure summary.
- **API and events:** none.
- **UI:** The departure summary and the one sentence.
- **Repo placement:** `packages/core/src/vault/key-rotation.ts` (new).
- **Dependencies:** ENC-530, ENC-531, ENC-539.
- **Acceptance:**
  - [ ] The cached copy point is stated.
  - [ ] The never connecting device point is stated.
  - [ ] The summary lists epochs with counts.
  - [ ] The one sentence is shown.
  - [ ] Re-encrypting old content is a separate job.
  - [ ] The old key decrypt test exists.
  - [ ] The limits repeat the point.
- **Test plan:** an old key decrypt test, a summary count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-rotation.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no rotation, so nothing states what it does not unread.
- **Arabic and RTL:** The one sentence is a single Arabic sentence.

### ENC-533 Re-encrypting old content under the new epoch

- **Parent / sub-features:** parent ENC-530; children ENC-512
- **What it does:** Re-encryption is an optional batch job with the same resume and audit shape as the decrypt job, and it is honest about the copy problem.
- **Rules and edge cases:**
  - 1. The job runs per workspace, in batches of 50, and is resumable from the last committed batch.
  - 2. It re-encrypts the current version of each item and leaves older versions under the old epoch.
  - 3. Progress is items done and items total, fixed at start.
  - 4. The job cannot delete the old epoch key until no version references it, which usually means never for items with history.
  - 5. The person is told that re-encryption does not recall copies already read, in the same one sentence as ENC-532.
  - 6. The job writes an audit row per batch with the count and the epoch pair.
  - 7. Cancelling stops after the current batch, and a workspace with a mix of epochs is a valid state.
- **Data:** the job record with the epoch pair.
- **API and events:** the job progress events.
- **UI:** The progress line with the epoch pair.
- **Repo placement:** `packages/core/src/vault/key-rotation.ts` (new).
- **Dependencies:** ENC-531, ENC-512, ENC-532.
- **Acceptance:**
  - [ ] Batches of 50 and resumable.
  - [ ] Current versions only.
  - [ ] Progress shows done and total.
  - [ ] The old key is kept while history references it.
  - [ ] The one sentence is shown.
  - [ ] One audit row per batch with the epoch pair.
  - [ ] Cancel leaves a valid state.
- **Test plan:** a resume test, a history reference test, an audit row test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-rotation.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no re-encryption job, and `packages/core/src/vault/` holds no batch job of any kind.
- **Arabic and RTL:** The progress line is Arabic with counts in Arabic digits.

### ENC-534 What a rotation costs

- **Parent / sub-features:** parent ENC-530
- **What it does:** The cost is shown before the action, in items and in device ceremonies, so an owner is not surprised by a long job.
- **Rules and edge cases:**
  - 1. The confirmation states the item count, the version count, and the number of devices that must fetch the new key.
  - 2. A workspace above 50,000 items gets a warning that the job runs for hours, with the estimate in hours rounded up.
  - 3. The cost is computed from counts the service already has, and no content is decrypted to compute it.
  - 4. Each device fetches the new epoch key once, on its next request, and the confirmation states that a device offline for a long time keeps working under the old key until it connects.
  - 5. The rotation itself is fast, because only the epoch and key change; the cost is in re-encryption, which is optional.
  - 6. The confirmation separates the two costs so a person can rotate without re-encrypting.
  - 7. A test asserts that the cost estimate does not decrypt anything.
- **Data:** the counts for the confirmation.
- **API and events:** none.
- **UI:** The confirmation with two cost lines.
- **Repo placement:** `apps/web/src/components/vault/rotation-confirm.tsx` (new).
- **Dependencies:** ENC-530, ENC-533, ENC-532.
- **Acceptance:**
  - [ ] Three counts are shown.
  - [ ] The 50,000 warning exists with an hours estimate.
  - [ ] Counts come without decryption.
  - [ ] The offline device behaviour is stated.
  - [ ] Rotation and re-encryption costs are separate.
  - [ ] The two lines are separate.
  - [ ] The no decrypt test exists.
- **Test plan:** a cost estimate test, a threshold warning test, a no decrypt test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-rotation.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `apps/web/src/components/vault/` is not a directory.
- **Arabic and RTL:** The two cost lines are Arabic with counts in Arabic digits.

### ENC-535 A rotation while a device is stale

- **Parent / sub-features:** parent ENC-530; children ENC-240
- **What it does:** A device that has not connected since the rotation writes under the old epoch, and the vault repairs that on the next sync rather than losing the write.
- **Rules and edge cases:**
  - 1. A stale device can read and write under the old epoch, because it does not know about the rotation.
  - 2. A write under an old epoch is accepted and marked with its epoch, and it is not rejected, because rejecting would lose the person's work.
  - 3. On the next sync the device learns the current epoch and re-encrypts its pending writes before uploading them, or uploads them under the old epoch and the re-encryption job picks them up.
  - 4. The choice is the second: upload under the old epoch and let the job handle it, because it needs no key access on a device that may not have the new key.
  - 5. The device shows a notice that a new key is available and that it will fetch it on the next connection.
  - 6. The audit log records writes under an old epoch with the epoch number, so a reviewer can see the window.
  - 7. A test asserts that a write under an old epoch is never dropped and is re-encrypted by the job.
- **Data:** the epoch on each write.
- **API and events:** none.
- **UI:** The new key notice on a stale device.
- **Repo placement:** `packages/core/src/vault/key-rotation.ts` (new).
- **Dependencies:** ENC-240, ENC-531, ENC-533.
- **Acceptance:**
  - [ ] A stale device can write under the old epoch.
  - [ ] The write is accepted, not rejected.
  - [ ] The job re-encrypts it.
  - [ ] The upload first choice is stated with its reason.
  - [ ] The notice exists.
  - [ ] Old epoch writes are audited.
  - [ ] The no drop test exists.
- **Test plan:** a stale write test, a job pickup test, a notice test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-rotation.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no epoch, so no stale-device write to repair.
- **Arabic and RTL:** The notice is one Arabic sentence.

### ENC-536 A rotation that fails halfway

- **Parent / sub-features:** parent ENC-530
- **What it does:** A rotation is one transaction for the epoch and per batch for re-encryption, so a failure never leaves content under a key nobody holds.
- **Rules and edge cases:**
  - 1. The epoch change and the new key material are written in one transaction, and a failure leaves the old epoch.
  - 2. The new epoch key is stored on the service before the epoch is announced, so a device that fetches the epoch always finds a key.
  - 3. Re-encryption is per batch, so a failure leaves a mix of epochs, which is a valid state.
  - 4. A rotation that fails before the announcement is retried by the same action, and the retry uses a fresh key rather than the failed one.
  - 5. A test asserts that no item is ever marked with an epoch whose key is missing.
  - 6. The failure is recorded with the step that failed, and the person sees one message with a retry action.
  - 7. A partial state is never described as complete, and the settings show the epochs in use.
- **Data:** the rotation step record.
- **API and events:** the rotation failure event.
- **UI:** The one message with retry.
- **Repo placement:** `packages/core/src/vault/key-rotation.ts` (new).
- **Dependencies:** ENC-530, ENC-531, ENC-533.
- **Acceptance:**
  - [ ] The epoch change is one transaction.
  - [ ] The key is stored before the announcement.
  - [ ] A mix of epochs is valid.
  - [ ] A retry uses a fresh key.
  - [ ] The missing key test exists.
  - [ ] The failed step is recorded.
  - [ ] The settings show the epochs in use.
- **Test plan:** a failure at each step test, a retry test, an epoch key presence test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-rotation.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists.
- **Arabic and RTL:** The failure message is one Arabic sentence with a retry label.

### ENC-537 The audit trail of a rotation

- **Parent / sub-features:** parent ENC-530; children PRM-040
- **What it does:** A rotation is reviewable by epoch, reason, actor and counts, and the trail never contains key material.
- **Rules and edge cases:**
  - 1. The trail has rows for the decision, the revocation of the departed person's keys, the epoch change, and each re-encryption batch.
  - 2. Each row records the workspace, the epoch before and after, the actor or the policy that triggered it, and the counts.
  - 3. No row records key material, a key fingerprint, or a wrapped key.
  - 4. A reviewer can filter by epoch and see every item written under it (ENC-531).
  - 5. The trail survives workspace deletion in the account audit export (PRM-510).
  - 6. A policy triggered rotation records the policy id, so a reviewer can see why no person asked.
  - 7. Rows are append only, and a correction is a new row.
- **Data:** the audit rows.
- **API and events:** the rotation audit class.
- **UI:** The reviewer filter by epoch.
- **Repo placement:** `packages/core/src/permissions/audit-events.ts` (new).
- **Dependencies:** PRM-040, ENC-530, PRM-510.
- **Acceptance:**
  - [ ] Four kinds of row exist.
  - [ ] Each row has epochs, actor or policy, and counts.
  - [ ] No key material in any row.
  - [ ] The epoch filter works.
  - [ ] The trail survives deletion.
  - [ ] The policy id is recorded.
  - [ ] Rows are append only.
- **Test plan:** an audit trail test across a rotation, an epoch filter test, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-rotation.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no rotation audit class exists: `packages/core/src/permissions/audit-events.ts` is absent and no `AuditEvent` type exists in apps/web/src, packages/core/src or packages/db/src. Audit rows are literal actions passed to `writeAudit`, for example `member.removed` at `packages/db/src/repos/workspace-admin.ts:456`.
- **Arabic and RTL:** The audit labels are Arabic and epoch numbers stay in Latin digits.

### ENC-538 Rotation for a workspace with several owners

- **Parent / sub-features:** parent ENC-530; children ENC-502
- **What it does:** Every owner who holds the key must be able to get the new one, and a rotation never leaves an owner without access.
- **Rules and edge cases:**
  - 1. The new epoch key is wrapped for every current owner and for the workspace recovery route (ENC-070).
  - 2. A rotation is refused when the recovery route is missing, because a rotation with no recovery is one lost device from a dead vault.
  - 3. An owner who is offline gets the new key on the next connection and keeps reading old content with the old key in the meantime.
  - 4. The confirmation lists the owners who will receive the new key, by name and device count.
  - 5. A rotation removes the departed person's wrapping as part of the epoch change, and the removal is recorded.
  - 6. A test asserts that every owner can decrypt a new item after a rotation with no further action.
  - 7. An owner whose device key was invalidated (ENC-500) must re-enrol before the rotation completes, and the confirmation says so.
- **Data:** the wrapping list per epoch.
- **API and events:** none.
- **UI:** The owner list in the confirmation.
- **Repo placement:** `packages/core/src/vault/key-rotation.ts` (new).
- **Dependencies:** ENC-070, ENC-502, ENC-500.
- **Acceptance:**
  - [ ] The key is wrapped for every owner and the recovery route.
  - [ ] No recovery route refuses the rotation.
  - [ ] An offline owner catches up on connect.
  - [ ] The confirmation lists owners and device counts.
  - [ ] The departed wrapping is removed and recorded.
  - [ ] The every owner test exists.
  - [ ] An invalidated device must re-enrol first.
- **Test plan:** an owner matrix test, a missing recovery route test, an invalidated device test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-rotation.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no rotation and no multi-owner key distribution.
- **Arabic and RTL:** Owner names keep their own script and the device count uses Arabic digits.

### ENC-539 What a rotation cannot promise

- **Parent / sub-features:** parent ENC-530
- **What it does:** The limits are stated, because a rotation sounds like it takes back access and it does not.
- **Rules and edge cases:**
  - 1. It cannot unread content the departed person already read or cached.
  - 2. It cannot reach a copy on a device that never connects again.
  - 3. It cannot re-encrypt history without the optional job, and even that keeps old versions under the old key.
  - 4. It cannot protect a workspace with no recovery route, which is why such a rotation is refused.
  - 5. It cannot prevent a current owner from reading everything, because an owner holds the key by design.
  - 6. It cannot hide the epoch numbers from a reader who can see the item header.
  - 7. Nothing here weakens encryption, and a conflict between a faster rotation and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the vault settings help.
- **Repo placement:** `packages/core/src/vault/key-rotation.ts` (new).
- **Dependencies:** ENC-530, ENC-532, ENC-538.
- **Acceptance:**
  - [ ] The unread limit is stated.
  - [ ] The never connecting device limit is stated.
  - [ ] The history limit is stated.
  - [ ] The recovery route limit is stated.
  - [ ] The owner limit is stated.
  - [ ] The epoch visibility limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a settings help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.

### ENC-1316 An item whose epoch key is gone

- **Parent / sub-features:** parent ENC-531
- **What it does:** Names the state a rotation creates and nothing else covers: an item the client can see and cannot open.
- **Rules and edge cases:**
  - 1. A client that holds an item's ciphertext but not its epoch key cannot read it, and says so. A pending fetch is not a lock: while the client is fetching the key it shows a loading state, and the locked reason appears only when the key cannot be obtained, because the client is not a custodian of that epoch.
  - 2. It does not delete, rewrite, re-seal or skip the item, and it never renders it as empty.
  - 3. It shows the item as locked with an explicit reason: sealed under a key you no longer hold. The lock is per item, and the rest of the vault stays readable.
  - 4. Backup and export carry a locked item's bytes unchanged. The search index records only that the item exists, its type and that it is locked, never any text derived from it, and a locked item never appears in results as a match.
  - 5. A locked item survives a sync round trip unchanged.
  - 6. A test asserts four things: an item with a missing epoch key renders locked rather than empty, a sync round trip leaves its bytes unchanged, a search for a phrase that only the locked item contains returns nothing, and an item whose epoch key is still being fetched shows the loading state rather than the lock.
- **Data:** the item's epoch, already required by ENC-531. The lock is derived from whether the client holds the epoch key, never stored as a flag.
- **API and events:** the item read returns the locked state with a reason code; no new event.
- **UI:** the locked row in the item list and the item detail, both with the same one-sentence reason.
- **Repo placement:** `packages/core/src/vault/locked-item.ts` (new), beside the future key-rotation module.
- **Dependencies:** ENC-531, ENC-530.
- **Acceptance:**
  - [ ] A missing epoch key shows locked, never empty.
  - [ ] A locked item is never deleted, rewritten or skipped.
  - [ ] The reason names the missing key.
  - [ ] Backup and export carry its bytes unchanged.
  - [ ] The index records existence, type and lock, and nothing derived from the content.
  - [ ] A locked item never appears as a search match.
  - [ ] The three-assertion test exists.
- **Test plan:** a missing-key fixture test, a sync round-trip test, a search exclusion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no epoch exists, so no item can be locked this way yet.
- **Arabic and RTL:** the reason is one Arabic sentence, and the identifier stays Latin.
