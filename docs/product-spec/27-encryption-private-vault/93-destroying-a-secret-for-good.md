# 27.93 Destroying a secret for good

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/private-vault/clipboard.ts` exists and the import graph reaches it; `apps/web/tests/vault-shred-api.test.ts` imports it; not driven in a browser.

A person deletes a secret and expects it gone. These entries say what the product can erase and what it cannot.

### ENC-920 A delete removes the secret from the current state

- **Parent / sub-features:** children ENC-921 (delete), ENC-925 (copies), ENC-929 (limits)
- **What it does:** A delete removes the item from the current payload on every device at the next sync, and the item's tombstones keep the id from coming back.
- **Rules and edge cases:**
  - 1. The delete writes a tombstone with the item id and the time, and the next payload omits the item's fields.
  - 2. Every device applies the tombstone and drops its local copy on its next sync.
  - 3. A test asserts that a deleted item's fields are absent from the next payload.
  - 4. The tombstone is kept so a stale device cannot resurrect the item (ENC-873).
  - 5. A device that never syncs keeps its local copy, and the limits say so.
  - 6. The delete is recorded as an event with the item id and no field values.
  - 7. The limits say that a delete removes the item from the current state and does not reach a copy already taken.
- **Data:** the tombstone.
- **API and events:** the item deleted event.
- **UI:** The delete confirmation.
- **Repo placement:** `packages/core/src/vault/destroy.ts` (new).
- **Dependencies:** ENC-560, ENC-873, ENC-921.
- **Acceptance:**
  - [ ] A tombstone is written.
  - [ ] Devices drop the item.
  - [ ] The payload test exists.
  - [ ] The tombstone prevents resurrection.
  - [ ] The unsynced device case is stated.
  - [ ] The event holds no values.
  - [ ] The taken copy limit is stated.
- **Test plan:** a delete test, a payload test, a resurrection test.
- **Sources:** our design.
- **Baseline:** `[~]` the destructive path exists with its scopes: `ShredScope = 'vault_reset' | 'device_wipe' | 'account_delete'` (`packages/core/src/private-vault/shred.ts:13`), `ShredStep` (15), `ShredStore` (21), `ShredError` (32), `ShredResult` (42) and `runShred` (59). The old line said there is no tombstone model; the module is a step runner over a store rather than a tombstone, and both statements are now made in one place.
- **Arabic and RTL:** The confirmation is Arabic.

### ENC-921 A delete that a person confirms by typing

- **Parent / sub-features:** parent ENC-920
- **What it does:** Deleting an item that has copies on other devices needs the item's name typed, since it cannot be undone from this device alone.
- **Rules and edge cases:**
  - 1. The confirmation asks for the item's name and refuses a mismatch.
  - 2. The screen says how many devices have synced the item, where that count is known.
  - 3. A test asserts that a wrong name blocks the delete.
  - 4. A delete of an item with no other synced device asks for one confirmation and no typing.
  - 5. The confirmation names the undo window, if the product offers one for a delete (ENC-922).
  - 6. The typed name is not stored, since it is a confirmation and not data.
  - 7. The limits say that a typed confirmation slows a mistake and does not prevent one.
- **Data:** none new.
- **API and events:** none.
- **UI:** The typed confirmation.
- **Repo placement:** `packages/core/src/vault/destroy.ts` (new).
- **Dependencies:** ENC-920, ENC-873, ENC-922.
- **Acceptance:**
  - [ ] The name is required.
  - [ ] The device count is shown.
  - [ ] The mismatch test exists.
  - [ ] A single device needs no typing.
  - [ ] The undo window is named.
  - [ ] The name is not stored.
  - [ ] The mistake limit is stated.
- **Test plan:** a confirmation test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the typed confirmation exists: `SHRED_CONFIRM_WORD = 'delete'` (`packages/core/src/private-vault/shred.ts:49`) with `assertKeysFirst` (51), which refuses a step order that destroys a store before its keys.
- **Arabic and RTL:** The confirmation is Arabic.

### ENC-922 An undo window for a delete

- **Parent / sub-features:** parent ENC-920
- **What it does:** A deleted item goes to a stated trash for thirty days, and after that the tombstones make the delete final.
- **Rules and edge cases:**
  - 1. The trash holds deleted items for thirty days, which is our number, and it is readable by the item's admins.
  - 2. A restore from the trash brings the item back with its fields and its version.
  - 3. After thirty days the item's fields are removed from the trash and the tombstone stands.
  - 4. A test asserts that a restore after thirty days is refused.
  - 5. The trash's contents are encrypted under the vault key, like the rest of the payload.
  - 6. A person can empty the trash early, and that action needs the typed confirmation (ENC-921).
  - 7. The limits say that a deleted item is recoverable for thirty days and not after, and the help says so before the delete.
- **Data:** the trash entries.
- **API and events:** the item restored event.
- **UI:** The trash view.
- **Repo placement:** `packages/core/src/vault/destroy.ts` (new).
- **Dependencies:** ENC-920, ENC-921, ENC-560.
- **Acceptance:**
  - [ ] Thirty days is stated.
  - [ ] Restore works.
  - [ ] Fields are removed after the window.
  - [ ] The late restore test exists.
  - [ ] The trash is encrypted.
  - [ ] Emptying needs confirmation.
  - [ ] The window limit is stated.
- **Test plan:** a trash test, a restore test, an encryption scan test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secure-delete.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no undo window. `runShred` (`packages/core/src/private-vault/shred.ts:59`) destroys and returns a `ShredResult` (42); nothing offers a reversal.
- **Arabic and RTL:** The trash view is Arabic.

### ENC-923 A delete of a single field

- **Parent / sub-features:** parent ENC-920
- **What it does:** Deleting one field of an item removes that field from the payload and leaves the item, and the item's version moves so a stale write cannot bring the field back.
- **Rules and edge cases:**
  - 1. The field is removed and the item's version increments, per the conflict rule (ENC-873).
  - 2. A stale device that writes the field again fails its version check and becomes a conflict.
  - 3. A test asserts that a deleted field does not return from a stale write.
  - 4. The item's own history records the field's removal with the field name and no value.
  - 5. The trash does not hold a single field, since a field is not an item (ENC-922).
  - 6. The undo of a field delete is the person typing the value again, which the help says.
  - 7. The limits say that a field delete is not undoable and not trashable, and the help says so before the action.
- **Data:** none new.
- **API and events:** the field deleted event.
- **UI:** The field action.
- **Repo placement:** `packages/core/src/vault/destroy.ts` (new).
- **Dependencies:** ENC-920, ENC-873, ENC-922.
- **Acceptance:**
  - [ ] The field is removed and the version moves.
  - [ ] A stale write conflicts.
  - [ ] The stale write test exists.
  - [ ] The history names the field.
  - [ ] No field trash.
  - [ ] The undo is retyping.
  - [ ] The no undo limit is stated.
- **Test plan:** a field delete test, a stale write test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secure-delete.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no proof that a remote copy is gone. The nearest piece is `ShredResult` (42), which reports what the local steps did.
- **Arabic and RTL:** The action is Arabic.

### ENC-924 A delete that another device undoes by writing

- **Parent / sub-features:** parent ENC-920
- **What it does:** A device that still holds a deleted item cannot write it back, because the tombstone outranks a newer version from a device that missed the delete.
- **Rules and edge cases:**
  - 1. The tombstone carries the time of the delete, and a write from a device whose last sync predates it is refused.
  - 2. The refused write reports a conflict and offers to keep the device's copy as a new item with a new id.
  - 3. A test asserts that a pre delete write is refused.
  - 4. The new item path is a copy and not a resurrection, and the help says so.
  - 5. The tombstone is kept for a stated period, which is one year in our design, and the rule says what happens after.
  - 6. After the tombstone period a write of the same id is refused outright, since the id is retired.
  - 7. The limits say that a device offline for longer than the tombstone period loses its copy of the item, and the copy path is the recovery.
- **Data:** the tombstone time.
- **API and events:** the write refused event.
- **UI:** The conflict view.
- **Repo placement:** `packages/core/src/vault/destroy.ts` (new).
- **Dependencies:** ENC-920, ENC-873, ENC-902.
- **Acceptance:**
  - [ ] The tombstone time is checked.
  - [ ] The write is refused.
  - [ ] The refusal test exists.
  - [ ] The copy path is named.
  - [ ] The tombstone period is stated.
  - [ ] A retired id is refused.
  - [ ] The long offline limit is stated.
- **Test plan:** a refusal test, a copy path test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secure-delete.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no case of a backup that outlives the delete.
- **Arabic and RTL:** The view is Arabic.

### ENC-925 The copies a delete cannot reach

- **Parent / sub-features:** parent ENC-920
- **What it does:** A list states the copies a delete leaves behind, so a person knows what a delete means.
- **Rules and edge cases:**
  - 1. The list names a copy pasted into another app, a printed sheet, an exported file, a folder copy not yet synced, and a device that has not synced.
  - 2. The list appears in the delete confirmation and in the help.
  - 3. A test asserts that the list has all five entries.
  - 4. Each entry says what the product can do about it, and for three of them the answer is nothing.
  - 5. The folder copy entry points at the folder rule, since a folder copy is written by the vault (ENC-870).
  - 6. The list is short, since a wall of text is not read at the moment of a delete.
  - 7. The limits say that a delete is a delete from the vault and not from the world.
- **Data:** none.
- **API and events:** none.
- **UI:** The list.
- **Repo placement:** `packages/core/src/vault/destroy.ts` (new).
- **Dependencies:** ENC-920, ENC-870, ENC-860.
- **Acceptance:**
  - [ ] Five copies are listed.
  - [ ] The list appears in two places.
  - [ ] The list test exists.
  - [ ] Each entry says what is possible.
  - [ ] The folder entry is linked.
  - [ ] The list is short.
  - [ ] The world limit is stated.
- **Test plan:** a list test, a copy review, a render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secure-delete.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no per-item destroy distinct from a scope. `ShredScope` (`packages/core/src/private-vault/shred.ts:13`) names three whole-vault acts.
- **Arabic and RTL:** The list is Arabic.

### ENC-926 A delete of a whole vault

- **Parent / sub-features:** parent ENC-920
- **What it does:** Deleting a vault removes its items and its key material, and the action needs the key and a typed confirmation.
- **Rules and edge cases:**
  - 1. The action needs an unlock and the vault's own name typed.
  - 2. It removes the payload, the tombstones, and the wrapped key records on the account.
  - 3. A test asserts that the key record is gone after the delete.
  - 4. The account's other vaults are untouched.
  - 5. A workspace that held a recovery share of the vault gets one line saying the vault is gone (ENC-791).
  - 6. The action records one audit line per workspace that had access.
  - 7. The limits say that a deleted vault's ciphertext in a folder copy is still openable with a key someone kept, and the help says so.
- **Data:** none new.
- **API and events:** the vault deleted event.
- **UI:** The typed confirmation.
- **Repo placement:** `packages/core/src/vault/destroy.ts` (new).
- **Dependencies:** ENC-920, ENC-560, ENC-791.
- **Acceptance:**
  - [ ] The key and the name are required.
  - [ ] The payload and key records go.
  - [ ] The key record test exists.
  - [ ] Other vaults are untouched.
  - [ ] Custodians get one line.
  - [ ] Audit lines are written.
  - [ ] The kept key limit is stated.
- **Test plan:** a vault delete test, a key record test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secure-delete.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no destroy that waits for a sync to confirm.
- **Arabic and RTL:** The confirmation is Arabic.

### ENC-927 A delete that a person asks for by support

- **Parent / sub-features:** parent ENC-920; children PRM-480
- **What it does:** A support person cannot delete a vault's items, and the product has no support path that does.
- **Rules and edge cases:**
  - 1. The support role holds no vault key and no delete grant, per the support rule (PRM-480).
  - 2. A support person can help a person find the delete action and cannot perform it.
  - 3. A test asserts that the support role has no delete path.
  - 4. A support access session records what it read and never writes (PRM-481).
  - 5. A person who wants their data gone deletes the vault themselves, or an admin deletes it under the workspace rule (ENC-926).
  - 6. The support help says that a delete is the person's own action.
  - 7. The limits say that a support team cannot promise a deletion, since it cannot reach the content.
- **Data:** none new.
- **API and events:** none.
- **UI:** The support help.
- **Repo placement:** `packages/core/src/vault/destroy.ts` (new).
- **Dependencies:** ENC-920, PRM-480, PRM-481.
- **Acceptance:**
  - [ ] Support holds no key.
  - [ ] Support cannot delete.
  - [ ] The no path test exists.
  - [ ] Support reads and does not write.
  - [ ] The person's own action is named.
  - [ ] The help says so.
  - [ ] The support limit is stated.
- **Test plan:** a role test, an action scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secure-delete.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no destroy under a hold.
- **Arabic and RTL:** The help is Arabic.

### ENC-928 A delete in an archived workspace

- **Parent / sub-features:** parent ENC-920; children PRM-850
- **What it does:** A person can delete their own items while a workspace is archived, and a workspace level delete waits for an unarchive or an admin action.
- **Rules and edge cases:**
  - 1. A person's own item delete is allowed, since the item is theirs.
  - 2. An admin's bulk delete of the workspace's items is refused while archived, since an archive is read only.
  - 3. A test asserts that a person can delete an own item in an archived workspace.
  - 4. The trash still works, and the thirty day window runs from the delete (ENC-922).
  - 5. A restore in an archived workspace is refused, since a restore is a write.
  - 6. The audit line is written in the archived workspace, since an audit is not a content write.
  - 7. The limits say that an archived workspace can still lose items to their owners, and the archive is not a freeze on ownership.
- **Data:** none new.
- **API and events:** none.
- **UI:** The archived state.
- **Repo placement:** `packages/core/src/vault/destroy.ts` (new).
- **Dependencies:** ENC-920, PRM-850, ENC-922.
- **Acceptance:**
  - [ ] Own deletes are allowed.
  - [ ] Bulk admin deletes are refused.
  - [ ] The own delete test exists.
  - [ ] The trash works.
  - [ ] Restore is refused.
  - [ ] Audit lines are written.
  - [ ] The ownership limit is stated.
- **Test plan:** an archive test, a bulk test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secure-delete.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no record of a destroy beyond the local result. `ACCESS_LOG_KEY` (`packages/core/src/private-vault/clipboard.ts:19`) is the log constant and `packages/core/src/private-vault/shred.ts` does not write to it.
- **Arabic and RTL:** The state is Arabic.

### ENC-929 What a delete cannot promise

- **Parent / sub-features:** parent ENC-920
- **What it does:** The limits are stated, because a delete button promises more than any product can keep.
- **Rules and edge cases:**
  - 1. It cannot reach a copy pasted elsewhere, a print, or an export.
  - 2. It cannot reach a folder copy before its next sync, or a device that never syncs again.
  - 3. It cannot make a ciphertext copy unreadable to someone who kept the key, and rotating the key does not reach a copy already taken.
  - 4. It cannot undo a delete after the thirty day window.
  - 5. It cannot delete a single field through the trash, since the trash holds items.
  - 6. It cannot be performed by support on a person's behalf.
  - 7. Nothing here weakens a permission check, and a conflict between a quick delete and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the delete help.
- **Repo placement:** `packages/core/src/vault/destroy.ts` (new).
- **Dependencies:** ENC-920, ENC-925, ENC-922.
- **Acceptance:**
  - [ ] The copy limit is stated.
  - [ ] The unsynced limit is stated.
  - [ ] The kept key limit is stated.
  - [ ] The window limit is stated.
  - [ ] The field limit is stated.
  - [ ] The support limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for destruction. The nearest bounds are the three `ShredScope` values.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
