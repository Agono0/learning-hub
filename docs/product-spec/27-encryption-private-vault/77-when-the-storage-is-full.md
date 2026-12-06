# 27.77 When the storage is full

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/errors/index.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

An encrypted write can fail because there is no room. These entries say what the vault does with a full store, and what it never does to make room.

### ENC-760 A full store fails the write and keeps the old item

- **Parent / sub-features:** children ENC-761 (space check), ENC-764 (cleanup), ENC-769 (limits)
- **What it does:** A write that does not fit fails whole, and the item's previous version stays readable.
- **Rules and edge cases:**
  - 1. The write is refused before any chunk is stored when the store reports no room, using the size the write needs.
  - 2. A write that fails partway removes its own chunks and leaves the previous version intact.
  - 3. The person sees one line saying the store is full and how much is needed, in a size a person can read.
  - 4. A test asserts that a failed write leaves the previous version readable.
  - 5. The failure does not mark the item as broken, and the item's state is unchanged.
  - 6. The vault does not compress or re-encrypt other items to make room, since that would change data the person did not ask to change.
  - 7. The limits say that a store can be full for reasons the vault cannot see, such as another tenant, and the message says only what the store reported.
- **Data:** none new.
- **API and events:** the write refused event.
- **UI:** The one line with the size.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-560, ENC-761.
- **Acceptance:**
  - [ ] The write is refused before storing.
  - [ ] A partial write removes its chunks.
  - [ ] The previous version stays readable.
  - [ ] The previous version test exists.
  - [ ] The item state is unchanged.
  - [ ] No other item is compressed.
  - [ ] The store reason limit is stated.
- **Test plan:** a refusal test, a partial write test, a state test.
- **Sources:** our design.
- **Baseline:** `[~]` the failure is mapped and the write is not guarded: `encryptSyncPayload` in `packages/core/src/sync-crypto.ts` builds the whole ciphertext before returning, so nothing is written until the caller holds all of it, and a quota failure is mapped to the `storage` category at `packages/core/src/errors/index.ts:162` with the sentence at `:106`. No space check runs before the write.
- **Arabic and RTL:** The line is Arabic and the size uses Arabic digits.

### ENC-761 How much room a write needs

- **Parent / sub-features:** parent ENC-760
- **What it does:** The vault asks the store for its limit and reports the need against it, instead of guessing from a failed write.
- **Rules and edge cases:**
  - 1. The store's limit and current use come from the store's own report, and the vault does not keep its own tally as the source.
  - 2. The check adds the write size to the current use and compares with the limit.
  - 3. A store that does not report a limit gets no pre-check, and a failed write is handled by ENC-760.
  - 4. A test asserts that the pre-check uses the store's reported use.
  - 5. The reported need includes the chunk overhead, so the number is not smaller than what the write will take.
  - 6. The check runs once per write and not per chunk, so a large write does not poll the store.
  - 7. The limits say that the reported use can be stale by minutes, and a write that passes the check can still fail.
- **Data:** none stored.
- **API and events:** none.
- **UI:** The size line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-760, ENC-690, ENC-691.
- **Acceptance:**
  - [ ] The limit and use come from the store.
  - [ ] The check adds the write size.
  - [ ] No report means no pre-check.
  - [ ] The reported use test exists.
  - [ ] Chunk overhead is included.
  - [ ] One check per write.
  - [ ] The stale use limit is stated.
- **Test plan:** a pre-check test, an overhead test, a no report test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/full-store.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: nothing asks the store for its limit; no `storageEstimate` call exists in `packages/core/src` or `apps/web/src`.
- **Arabic and RTL:** The size line uses Arabic digits.

### ENC-762 A full store during a chunked upload

- **Parent / sub-features:** parent ENC-760
- **What it does:** A chunked upload that runs out of room mid way stops and reports which chunk failed, and the manifest is never written.
- **Rules and edge cases:**
  - 1. The upload stops at the chunk that fails, and the confirmed index is kept for a retry after cleanup.
  - 2. The manifest is not written, so no reader can see a partial file (ENC-694).
  - 3. The report names the chunk index and the size still needed.
  - 4. A test asserts that no manifest exists after a full store failure.
  - 5. The person can free space and retry, and the retry resumes from the confirmed index.
  - 6. A retry after 24 hours starts from the beginning, since the partial chunks are cleaned up (ENC-694).
  - 7. The limits say that a store full during the last chunk loses the whole upload, and the product does not keep the earlier chunks forever.
- **Data:** the confirmed index.
- **API and events:** the upload stopped event.
- **UI:** The report with the index and size.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-760, ENC-694, ENC-690.
- **Acceptance:**
  - [ ] The upload stops at the failing chunk.
  - [ ] No manifest is written.
  - [ ] The report names index and size.
  - [ ] The no manifest test exists.
  - [ ] A retry resumes.
  - [ ] A late retry restarts.
  - [ ] The last chunk limit is stated.
- **Test plan:** a mid upload failure test, a resume test, a late retry test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/full-store.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: there is no chunked upload to fail partway (see 70).
- **Arabic and RTL:** The report is Arabic with Arabic digits.

### ENC-763 A person who frees space

- **Parent / sub-features:** parent ENC-760
- **What it does:** The product shows what is taking room, in coarse groups, so a person can decide what to remove without a storage browser.
- **Rules and edge cases:**
  - 1. The storage view shows total use and use by three groups: items, versions, and conflicts.
  - 2. The groups are counts and sizes and not lists of items, since a list would be a second index of names.
  - 3. The view offers to remove old versions, which is a cleanup action with a confirmation and a count.
  - 4. A test asserts that the storage view lists no item names.
  - 5. Removing old versions keeps the current version of every item and every conflict branch.
  - 6. The cleanup is recorded with the count and the space freed.
  - 7. The limits say that the view cannot show another tenant's use on a shared store, and a store can still be full with the view showing room.
- **Data:** the group sizes.
- **API and events:** the cleanup event.
- **UI:** The storage view.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-760, ENC-750, ENC-561.
- **Acceptance:**
  - [ ] Three groups are shown.
  - [ ] No item names are listed.
  - [ ] Old version removal has a count and confirmation.
  - [ ] The no names test exists.
  - [ ] Current versions and branches are kept.
  - [ ] The cleanup is recorded.
  - [ ] The shared store limit is stated.
- **Test plan:** a view test, a cleanup test, a names scan test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/full-store.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no storage breakdown view exists.
- **Arabic and RTL:** The view is Arabic with Arabic digits.

### ENC-764 A store that is full because of conflicts

- **Parent / sub-features:** parent ENC-760
- **What it does:** Conflicts are counted separately in the storage view, so a person can resolve them to free room.
- **Rules and edge cases:**
  - 1. The conflicts group shows the space held by branches, computed from the branch sizes.
  - 2. The view offers to open the conflict list, which is the resolution path (ENC-751).
  - 3. Resolving a conflict frees the branch space only when the branch is removed, and a hold can prevent that (ENC-755).
  - 4. A test asserts that the conflicts group size falls after a branch is removed.
  - 5. The view does not remove branches on its own, since a branch may be the only copy of someone's work.
  - 6. The cleanup action for versions does not touch branches, and the two actions are separate.
  - 7. The limits say that a person who keeps every branch can keep a store full, and the product does not force a choice.
- **Data:** the branch sizes.
- **API and events:** none.
- **UI:** The conflicts group and the list link.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-760, ENC-751, ENC-755.
- **Acceptance:**
  - [ ] The group size is shown.
  - [ ] The list link exists.
  - [ ] Removal frees space only when the branch goes.
  - [ ] The size fall test exists.
  - [ ] No automatic branch removal.
  - [ ] The two cleanups are separate.
  - [ ] The keep branches limit is stated.
- **Test plan:** a group size test, a removal test, a separation test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/full-store.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no conflict count exists (see 76).
- **Arabic and RTL:** The view is Arabic.

### ENC-765 A write that fits but leaves no room to delete

- **Parent / sub-features:** parent ENC-760
- **What it does:** The vault refuses a write that would leave less than a small reserve, so a full store can still be cleaned up.
- **Rules and edge cases:**
  - 1. The reserve is a fixed small size, and the check requires the write size plus the reserve to fit.
  - 2. The refusal names the reserve as the reason, so a person does not think the write itself is too large.
  - 3. The reserve is not a hidden quota and is stated in the help with its size.
  - 4. A test asserts that a write that would leave less than the reserve is refused.
  - 5. The reserve is small enough that a store at 99 percent full can still delete items.
  - 6. The reserve applies per store and not per item.
  - 7. The limits say that another tenant can consume the reserve, and the vault cannot prevent that.
- **Data:** none.
- **API and events:** none.
- **UI:** The refusal naming the reserve.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-760, ENC-761, ENC-763.
- **Acceptance:**
  - [ ] The reserve is added to the check.
  - [ ] The refusal names the reserve.
  - [ ] The size is in the help.
  - [ ] The reserve test exists.
  - [ ] A 99 percent store can still delete.
  - [ ] The reserve is per store.
  - [ ] The tenant limit is stated.
- **Test plan:** a reserve test, a delete test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/full-store.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no reserve rule exists, so a write that would leave no room is not refused.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-766 A full store on a device that cannot sync

- **Parent / sub-features:** parent ENC-760
- **What it does:** A device that cannot sync because of a full store keeps its local items readable and queues its own changes.
- **Rules and edge cases:**
  - 1. Local reads work as before, since they need no store room.
  - 2. Local writes are accepted into the local vault while the store is full, up to a local cap, and the item shows as waiting to sync.
  - 3. The local cap is stated in the help, and a write past it is refused with the same full store message.
  - 4. A test asserts that a local write while the store is full is readable locally and marked waiting.
  - 5. The waiting state is shown on the item and in one line at the top of the list (ENC-683).
  - 6. A sync after space is freed uploads the queued changes in sequence order.
  - 7. The limits say that a device that queues a lot of changes and then loses its local vault loses them, and the product does not keep a second copy.
- **Data:** the queued changes on the device.
- **API and events:** none.
- **UI:** The waiting state.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-760, ENC-683, ENC-560.
- **Acceptance:**
  - [ ] Local reads work.
  - [ ] Local writes queue to a cap.
  - [ ] The cap is stated.
  - [ ] The waiting test exists.
  - [ ] The waiting line is shown.
  - [ ] A sync sends queued changes in order.
  - [ ] The local loss limit is stated.
- **Test plan:** a queue test, a cap test, a sync test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/full-store.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no offline queue for a full store exists in these modules.
- **Arabic and RTL:** The waiting line is Arabic.

### ENC-767 A full store and a hold

- **Parent / sub-features:** parent ENC-760; children PRM-790
- **What it does:** A hold can keep a full store full, and the product says which held items are taking the room.
- **Rules and edge cases:**
  - 1. The storage view names held items with their sizes, since a hold is the reason they cannot be removed.
  - 2. The view offers to open the holds list, which is the release path (PRM-796).
  - 3. The vault does not remove a held item to free room, and the refusal is recorded as a skipped cleanup.
  - 4. A test asserts that a held item survives a cleanup attempt.
  - 5. A release lets the next cleanup remove the item if its retention allows.
  - 6. The held items are listed by size and not by name, since the storage view lists no names.
  - 7. The limits say that a hold can leave a workspace unable to write, and the release is the only remedy the product offers.
- **Data:** none new.
- **API and events:** the cleanup skipped event.
- **UI:** The held items group and the holds link.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-760, PRM-790, PRM-796.
- **Acceptance:**
  - [ ] Held items are named with sizes.
  - [ ] The holds link exists.
  - [ ] A held item is never removed.
  - [ ] The survival test exists.
  - [ ] A release allows cleanup.
  - [ ] Sizes only, no names in the view.
  - [ ] The no write limit is stated.
- **Test plan:** a hold test, a cleanup test, a release test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/full-store.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no hold exists, so a held item cannot be named as taking room.
- **Arabic and RTL:** The view is Arabic.

### ENC-768 A full store during a vault move

- **Parent / sub-features:** parent ENC-760
- **What it does:** A move between vaults that runs out of room leaves the source intact and reports how much space the move needs.
- **Rules and edge cases:**
  - 1. The move needs room for the destination copy plus the reserve, and the pre-check uses that total.
  - 2. A move that fails leaves the source readable and removes the partial destination (ENC-698).
  - 3. The report gives the total needed, since a move is one operation from the person's view.
  - 4. A test asserts that a failed move leaves the source readable.
  - 5. The move does not remove the source until the destination manifest is written, which never happens on a full store.
  - 6. A person can free space and retry, and the retry starts the move again from the source.
  - 7. The limits say that a move needs room for two copies at once, and a store at half capacity cannot complete one.
- **Data:** none new.
- **API and events:** the move stopped event.
- **UI:** The report with the total.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-760, ENC-698, ENC-765.
- **Acceptance:**
  - [ ] The pre-check includes both copies and the reserve.
  - [ ] The source stays readable.
  - [ ] The report gives a total.
  - [ ] The source test exists.
  - [ ] The source goes only after the manifest.
  - [ ] A retry starts from the source.
  - [ ] The two copies limit is stated.
- **Test plan:** a move test, a failure test, a retry test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/full-store.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no vault move exists (see 698), so there is no move to run out of room.
- **Arabic and RTL:** The report is Arabic with Arabic digits.

### ENC-769 What a full store cannot promise

- **Parent / sub-features:** parent ENC-760
- **What it does:** The limits are stated, because a full store is a failure mode people read as a bug.
- **Rules and edge cases:**
  - 1. It cannot make room by itself, and it will not remove a version, a branch, or a held item to do it.
  - 2. It cannot see room another tenant is using on a shared store, so a write can fail while the view shows space.
  - 3. It cannot resume an upload whose partial chunks were cleaned up after 24 hours.
  - 4. It cannot keep a device's queued local changes if that device loses its local vault.
  - 5. It cannot protect the reserve from another tenant on the same store.
  - 6. It cannot complete a move without room for two copies at once.
  - 7. Nothing here weakens a permission check, and a conflict between freeing space automatically and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the storage help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-760, ENC-765, ENC-768.
- **Acceptance:**
  - [ ] The no automatic cleanup limit is stated.
  - [ ] The shared store limit is stated.
  - [ ] The upload resume limit is stated.
  - [ ] The queued changes limit is stated.
  - [ ] The reserve limit is stated.
  - [ ] The move limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: the lane catalog has no limits sentence about a full store.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
