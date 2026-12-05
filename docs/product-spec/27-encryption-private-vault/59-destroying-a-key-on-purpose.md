# 27.59 Destroying a key on purpose

**Baseline recheck, 2026-12-05, main 02520e002e:** 9 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/private-vault/shred.ts` exists and the import graph reaches it; `apps/web/tests/vault-shred-api.test.ts` imports it; not driven in a browser.

Sometimes the fastest way to make content unreadable is to destroy its key. These entries say when that is allowed, what it proves, and where it fails.

**Owed work, whole file: key destruction is not built.** There is no `key-destroy` module, no `destroyKey` anywhere, and no retire or revoke in `packages/core/src/private-vault/`. `packages/core/src/private-vault/shred.ts` exports `ShredScope` (line 13), `assertKeysFirst` (51) and `shredNotice` (94), and nothing outside that file references them: the plan has a name and no executor, so it looks wired, resolves to nothing, and passes every gate because no gate checks that a thing is used. Every entry below is a requirement, not behaviour.

### ENC-580 What key destruction does and does not do

- **Parent / sub-features:** children ENC-581 (when), ENC-585 (proof), ENC-589 (limits)
- **What it does:** Destroying an item key must make the ciphertext unreadable to everyone, including the service, and must leave the ciphertext in place until the deletion job removes it. Neither the destruction nor the tombstone exists today; this is owed work.
- **Rules and edge cases:**
  - 1. The key is deleted from every wrapping that holds it, and the deletion is a tombstone rather than a silent gap.
  - 2. The ciphertext stays until the normal deletion job runs, because removing the key first is what makes the removal safe to interrupt.
  - 3. No device can recover the content after the tombstone, and a device that held the key in memory loses it on its next lock.
  - 4. The tombstone records the time and the actor, and no content hash.
  - 5. A test asserts that a decrypt after the tombstone fails with the key destroyed reason and not a generic error.
  - 6. The service cannot reconstruct the key, and the limits say the service never had it.
  - 7. A tombstone is permanent and cannot be reversed by a restore of an older key version.
- **Data:** the key tombstone.
- **API and events:** the destruction event.
- **UI:** The item shows as permanently unreadable.
- **Repo placement:** `packages/core/src/vault/key-destroy.ts` (new).
- **Dependencies:** ENC-110, ENC-470, ENC-581.
- **Acceptance:**
  - [ ] The key is deleted from every wrapping.
  - [ ] Ciphertext waits for the deletion job.
  - [ ] Devices lose the key on lock.
  - [ ] The tombstone has time and actor only.
  - [ ] The specific error test exists.
  - [ ] The service cannot reconstruct it.
  - [ ] A tombstone is permanent.
- **Test plan:** a destroy test, an error code test, a restore test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-destruction.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no key destruction path exists: `packages/core/src/vault/key-destroy.ts` is absent, no `destroyKey` exists anywhere in the tree, and `packages/core/src/private-vault/` has no retire or revoke function. What does exist is a shred plan that nothing calls: `packages/core/src/private-vault/shred.ts` defines `ShredScope` ('vault_reset' | 'device_wipe' | 'account_delete', line 13), `assertKeysFirst` (line 51) and `shredNotice` (line 94), and a grep for those names outside that file returns nothing.
- **Arabic and RTL:** The unreadable label is a short Arabic phrase.

### ENC-581 When destruction is allowed

- **Parent / sub-features:** parent ENC-580
- **What it does:** Destruction happens on a normal deletion, on an account's request for one item, and on a legal order, and never as a shortcut around an approval.
- **Rules and edge cases:**
  - 1. A normal item deletion destroys the key after the deletion is confirmed, and the deletion job removes the ciphertext next.
  - 2. A person can ask for one item to be made permanently unreadable while keeping its place in history, and that request is their own item only.
  - 3. A workspace owner can destroy a workspace key only through the workspace deletion flow (PRM-510), not as a separate action.
  - 4. A legal order that requires destruction follows the legal hold process, and an active hold blocks destruction.
  - 5. Destruction is refused while any device holds the key and has not acknowledged a lock, and the refusal is retried later rather than forced.
  - 6. A test asserts that a held item cannot be destroyed.
  - 7. Each route is recorded with its route name, so a reviewer can see why a key went.
- **Data:** the destruction route.
- **API and events:** none.
- **UI:** The request screen for a permanent removal.
- **Repo placement:** `packages/core/src/vault/key-destroy.ts` (new).
- **Dependencies:** ENC-580, PRM-330, PRM-510.
- **Acceptance:**
  - [ ] Deletion destroys the key after confirmation.
  - [ ] A person can request it for their own item.
  - [ ] Workspace keys go only through the deletion flow.
  - [ ] A legal hold blocks it.
  - [ ] It waits for device acknowledgement.
  - [ ] The held item test exists.
  - [ ] The route is recorded.
- **Test plan:** a route test per case, a hold test, an acknowledgement test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-destruction.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no destruction path, so nothing states when it is allowed.
- **Arabic and RTL:** The request screen is Arabic.

### ENC-582 Waiting for devices to let go

- **Parent / sub-features:** parent ENC-580; children ENC-240
- **What it does:** Destruction waits for devices to acknowledge, and a device that never answers is listed rather than blocking forever.
- **Rules and edge cases:**
  - 1. A device acknowledges when it has dropped the key from memory, which happens on its next lock or its next connection.
  - 2. The service waits up to 7 days for acknowledgements and then proceeds with the devices that answered.
  - 3. A device that did not answer is recorded on the tombstone, so the record says which devices may still hold the key.
  - 4. The person who asked is told that one device did not answer, in one sentence, with no device name unless they own it.
  - 5. A test asserts that destruction proceeds after 7 days with the unanswered devices listed.
  - 6. The wait does not extend for a device whose key was already invalidated (ENC-500), because there is nothing to drop.
  - 7. The acknowledgement carries the device key id and no content.
- **Data:** acknowledgements per device.
- **API and events:** the acknowledgement call.
- **UI:** The one sentence about an unanswered device.
- **Repo placement:** `packages/core/src/vault/key-destroy.ts` (new).
- **Dependencies:** ENC-240, ENC-580, ENC-581.
- **Acceptance:**
  - [ ] The acknowledgement condition is defined.
  - [ ] The wait is 7 days.
  - [ ] Unanswered devices are recorded on the tombstone.
  - [ ] The one sentence is shown.
  - [ ] The proceed after 7 days test exists.
  - [ ] An invalidated key needs no wait.
  - [ ] The acknowledgement carries an id only.
- **Test plan:** an acknowledgement test, a timeout test, an invalidated key test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-destruction.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no device acknowledgement and no list of devices that never answered.
- **Arabic and RTL:** The one sentence is a single Arabic sentence.

### ENC-583 Destruction for one version only

- **Parent / sub-features:** parent ENC-580; children ENC-380
- **What it does:** A person can destroy the key of one old version and keep the current one readable, which is how a bad draft is removed without deleting the item.
- **Rules and edge cases:**
  - 1. Each version has its own key, so destroying one version's key leaves the others readable.
  - 2. The version stays in the history list as permanently unreadable, with its time and actor.
  - 3. The current version cannot be destroyed this way, because that would make the item unreadable and is a different action.
  - 4. A restored version from before the destruction is unaffected, since it has its own key.
  - 5. A test asserts that destroying a middle version leaves the first and last readable.
  - 6. The history view shows the destroyed version with no preview and no size.
  - 7. The action is available to a person with edit rights and is recorded with the route name.
- **Data:** per version keys and tombstones.
- **API and events:** none.
- **UI:** The history view with a destroyed version.
- **Repo placement:** `packages/core/src/vault/key-destroy.ts` (new).
- **Dependencies:** ENC-380, ENC-580, ENC-581.
- **Acceptance:**
  - [ ] Versions have their own keys.
  - [ ] The destroyed version stays listed.
  - [ ] The current version cannot be destroyed this way.
  - [ ] Restored versions are unaffected.
  - [ ] The middle version test exists.
  - [ ] No preview and no size for it.
  - [ ] The route is recorded.
- **Test plan:** a middle version test, a current version refusal test, a restore test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-destruction.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no per-version key, and `packages/core/src/vault/` has no versions module at all.
- **Arabic and RTL:** The history label is a short Arabic phrase.

### ENC-584 Destruction of a workspace key at the end of a workspace

- **Parent / sub-features:** parent ENC-580; children PRM-510
- **What it does:** Deleting a workspace destroys its key after the content deletion is confirmed, so the key does not outlive the data it protects.
- **Rules and edge cases:**
  - 1. The workspace deletion flow deletes content first and destroys the workspace key last, in one recorded sequence.
  - 2. A failure between the two leaves the key in place, which is the safe direction.
  - 3. The key destruction is recorded with the workspace and the time, and the record survives in the account audit export.
  - 4. A workspace under a legal hold cannot be deleted and so its key is not destroyed.
  - 5. A test asserts that the key is destroyed only after the content deletion reports success.
  - 6. The export contains no key material, only the event.
  - 7. The account's own key material is untouched by a workspace deletion, since accounts can have other workspaces.
- **Data:** the destruction event.
- **API and events:** the workspace deletion events.
- **UI:** The deletion summary line.
- **Repo placement:** `packages/core/src/vault/key-destroy.ts` (new).
- **Dependencies:** PRM-510, PRM-330, ENC-580.
- **Acceptance:**
  - [ ] Content first, key last.
  - [ ] A failure leaves the key.
  - [ ] The event is recorded and exported.
  - [ ] A hold blocks both.
  - [ ] The ordering test exists.
  - [ ] The export has no key material.
  - [ ] Other workspaces are untouched.
- **Test plan:** an ordering test, a failure test, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-destruction.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: deleting a workspace destroys no key.
- **Arabic and RTL:** The summary line is Arabic.

### ENC-585 Proving destruction happened

- **Parent / sub-features:** parent ENC-580
- **What it does:** The product can show that a key was destroyed, and it cannot prove that no copy of the key exists anywhere.
- **Rules and edge cases:**
  - 1. The proof is the tombstone plus the deletion of every wrapping, and the record names the wrappings that were deleted.
  - 2. The record shows the count of wrappings and the devices that acknowledged, and no key value or fingerprint.
  - 3. The product does not claim that a person who memorised the key has forgotten it, and the limits say so.
  - 4. A verification endpoint answers whether an item is destroyed, and it is readable by people with item access and by admins.
  - 5. A test asserts that the verification endpoint returns destroyed for a destroyed item and readable for a live one.
  - 6. The record is exportable with the audit export, and the export carries no key material.
  - 7. The wording is checked: the product says the key was destroyed, not that the data is gone, until the deletion job completes.
- **Data:** the destruction record.
- **API and events:** the verification call.
- **UI:** The verification result.
- **Repo placement:** `packages/core/src/vault/key-destroy.ts` (new).
- **Dependencies:** ENC-580, ENC-582, ENC-589.
- **Acceptance:**
  - [ ] The proof is the tombstone and wrapping deletions.
  - [ ] The record has counts and acknowledgements.
  - [ ] No claim about a memorised key.
  - [ ] The verification endpoint exists.
  - [ ] The endpoint test exists.
  - [ ] The record is exportable.
  - [ ] The wording distinguishes key and data.
- **Test plan:** a verification test, a wording review, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-destruction.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing records a destruction.
- **Arabic and RTL:** The verification result is a short Arabic phrase.

### ENC-586 Destruction and the version history of a shared item

- **Parent / sub-features:** parent ENC-580; children ENC-230
- **What it does:** A destroyed version of a shared item is destroyed for every reader at once, and a reader's cached copy is out of reach.
- **Rules and edge cases:**
  - 1. The tombstone applies to every wrapping, so every reader loses the version on the next request.
  - 2. A reader who has the version open sees the item become unreadable on the next sync, with a short notice.
  - 3. A reader who copied the content keeps the copy, and the limits say so.
  - 4. A conflict copy made from a destroyed version becomes unreadable too, because it shares the key.
  - 5. A test asserts that a conflict copy of a destroyed version cannot be read.
  - 6. The notice says the version was removed by the owner, without naming them.
  - 7. A share on the item survives the destruction, because the item still exists with other versions.
- **Data:** none new.
- **API and events:** none.
- **UI:** The short notice for readers.
- **Repo placement:** `packages/core/src/vault/key-destroy.ts` (new).
- **Dependencies:** ENC-230, ENC-580, ENC-583.
- **Acceptance:**
  - [ ] Every reader loses it on the next request.
  - [ ] An open item becomes unreadable with a notice.
  - [ ] Copies stay, stated.
  - [ ] Conflict copies become unreadable.
  - [ ] The conflict copy test exists.
  - [ ] The notice names no person.
  - [ ] The share survives.
- **Test plan:** a reader test, a conflict copy test, a notice copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-destruction.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no per-version keys, so no shared-version destruction.
- **Arabic and RTL:** The notice is one Arabic sentence.

### ENC-587 A key that is destroyed while a sync is in flight

- **Parent / sub-features:** parent ENC-580; children ENC-560
- **What it does:** A sync in flight at destruction time is refused on the service side, and the writing device is told the item is gone.
- **Rules and edge cases:**
  - 1. The service refuses an upload for a version whose key is tombstoned, with the key destroyed reason.
  - 2. The writing device keeps its local copy only if the person has not confirmed deletion, and the local copy becomes unreadable on the next lock.
  - 3. The device shows one message that the item was removed and that the local copy is gone.
  - 4. The refusal is recorded on the device and in the audit log.
  - 5. A test asserts that no upload after a tombstone lands on the service.
  - 6. The in flight upload's idempotency key is retired, so a retry cannot complete it later.
  - 7. The tombstone is checked in the same transaction as the upload acceptance, so a race cannot slip through.
- **Data:** the retired idempotency key.
- **API and events:** the refusal.
- **UI:** The one message on the device.
- **Repo placement:** `packages/core/src/vault/key-destroy.ts` (new).
- **Dependencies:** ENC-560, ENC-565, ENC-580.
- **Acceptance:**
  - [ ] Uploads after a tombstone are refused.
  - [ ] The local copy rule is stated.
  - [ ] One message is shown.
  - [ ] The refusal is recorded.
  - [ ] The no landing test exists.
  - [ ] The idempotency key is retired.
  - [ ] The check is in the same transaction.
- **Test plan:** a race test, a message test, an idempotency test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-destruction.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no service-side refusal for an in-flight sync of a destroyed item.
- **Arabic and RTL:** The one message is a single Arabic sentence.

### ENC-588 A destruction request that is withdrawn

- **Parent / sub-features:** parent ENC-580
- **What it does:** A request can be withdrawn before the tombstone is written, and not after, and the window is stated.
- **Rules and edge cases:**
  - 1. The window is the acknowledgement wait plus the queue time, and the screen shows the remaining time.
  - 2. Withdrawal is allowed by the person who asked and by an owner, and it is recorded.
  - 3. After the tombstone is written, withdrawal is impossible and the action is a new item, not a restored one.
  - 4. A test asserts that a withdrawal after the tombstone is refused with the permanent reason.
  - 5. A withdrawn request leaves the item readable and the acknowledgements are discarded.
  - 6. The screen says plainly that after the wait the removal cannot be stopped.
  - 7. The withdrawal is recorded with the actor and the time.
- **Data:** the request state.
- **API and events:** the withdrawal event.
- **UI:** The remaining time and the withdrawal action.
- **Repo placement:** `packages/core/src/vault/key-destroy.ts` (new).
- **Dependencies:** ENC-580, ENC-582, ENC-589.
- **Acceptance:**
  - [ ] The window is defined and shown.
  - [ ] Two actors can withdraw.
  - [ ] After the tombstone it is impossible.
  - [ ] The post tombstone refusal test exists.
  - [ ] A withdrawal leaves the item readable.
  - [ ] The screen states the point of no return.
  - [ ] The withdrawal is recorded.
- **Test plan:** a withdrawal test, a post tombstone test, a window display test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-destruction.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no destruction request, so no withdrawal window.
- **Arabic and RTL:** The remaining time uses Arabic digits.

### ENC-589 What key destruction cannot promise

- **Parent / sub-features:** parent ENC-580
- **What it does:** The limits are stated, because destroying a key is often described as deleting the data and it is not.
- **Rules and edge cases:**
  - 1. It cannot reach ciphertext on a device that never connects again, though the key there becomes useless only if the tombstone reaches it.
  - 2. It cannot erase a copy a reader made while the content was readable.
  - 3. It cannot prove that no copy of the key exists, only that every wrapping the product knows about was deleted.
  - 4. It cannot recover the content afterwards, by design, and no support route exists.
  - 5. It cannot remove the ciphertext before the deletion job runs, so the bytes may outlive the key for a time.
  - 6. It cannot make a legal hold compatible with itself, and a held item is not destroyed.
  - 7. Nothing here weakens encryption, and a conflict between a faster destruction and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the vault help.
- **Repo placement:** `packages/core/src/vault/key-destroy.ts` (new).
- **Dependencies:** ENC-580, ENC-582, ENC-585.
- **Acceptance:**
  - [ ] The offline device limit is stated.
  - [ ] The reader copy limit is stated.
  - [ ] The no proof of key copies limit is stated.
  - [ ] The no recovery limit is stated.
  - [ ] The ciphertext timing limit is stated.
  - [ ] The legal hold limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
