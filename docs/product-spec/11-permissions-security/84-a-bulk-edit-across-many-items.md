# 11.84 A bulk edit across many items

A bulk edit touches what many people share. These entries say who may run one, what it previews, and how it can be undone.

### PRM-880 A bulk edit previews before it applies

- **Parent / sub-features:** children PRM-881 (scope), PRM-886 (undo), PRM-889 (limits)
- **What it does:** A bulk edit shows the item count and the exact change before it applies, and the count must be typed above a threshold.
- **Rules and edge cases:**
  - 1. The preview lists the item count, the folders affected, and the one change the edit will make.
  - 2. Above 25 items the person types the count, so a large edit is deliberate.
  - 3. The preview runs over the items the person can update at the moment it runs, and it says so.
  - 4. A test asserts that a preview changes nothing.
  - 5. The preview is kept for 30 minutes and then must be run again, since the item set can change.
  - 6. The applied edit records the preview id, so the record shows what the person saw.
  - 7. The limits say that the preview is a snapshot and an item changed by someone else between preview and apply is still edited.
- **Data:** the preview record.
- **API and events:** the bulk preview event.
- **UI:** The preview with a typed count.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-010, PRM-040, PRM-881.
- **Acceptance:**
  - [ ] The preview shows count, folders and change.
  - [ ] Over 25 items the count is typed.
  - [ ] The preview is permission checked.
  - [ ] The no change test exists.
  - [ ] The preview expires in 30 minutes.
  - [ ] The preview id is recorded.
  - [ ] The snapshot limit is stated.
- **Test plan:** a preview test, a typed count test, an expiry test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no bulk operation.
- **Arabic and RTL:** The preview is Arabic with Arabic digits.

### PRM-881 Which items a bulk edit may touch

- **Parent / sub-features:** parent PRM-880
- **What it does:** A bulk edit touches only items the person can update, and an item they can only read is skipped and counted.
- **Rules and edge cases:**
  - 1. The check runs per item at apply time, so a share removed after the preview takes the item out.
  - 2. Skipped items are counted and listed by id in the record, without names.
  - 3. The edit does not fall back to a read, and it does not report success for a skipped item.
  - 4. A test asserts that a read only item is skipped and counted.
  - 5. An item under a hold can be edited, since a hold blocks deletion and not edits (PRM-790).
  - 6. An archived workspace refuses the whole edit, since it is a write.
  - 7. The limits say that a person with update on a folder but not on an item sees that item skipped, and the folder grant does not override an item denial.
- **Data:** the skipped ids in the record.
- **API and events:** none.
- **UI:** The skipped count.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-880, PRM-040, PRM-850.
- **Acceptance:**
  - [ ] The check runs per item at apply.
  - [ ] Skips are counted and listed by id.
  - [ ] No fallback and no false success.
  - [ ] The skip test exists.
  - [ ] Holds do not block edits.
  - [ ] An archived workspace refuses.
  - [ ] The folder grant limit is stated.
- **Test plan:** a skip test, a hold test, an archive test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The count uses Arabic digits.

### PRM-882 The changes a bulk edit may make

- **Parent / sub-features:** parent PRM-880
- **What it does:** A bulk edit can set a label, move to a folder, or set a due date, and it cannot change permissions or shares.
- **Rules and edge cases:**
  - 1. The allowed changes are a label, a folder move, and a due date, and each is a separate edit type.
  - 2. Shares, owners, and permissions are not offered, since a bulk share is the widest mistake the product could allow.
  - 3. A move is checked against the destination folder's write permission per item.
  - 4. A test asserts that a bulk edit has no share action.
  - 5. A label change is additive or replacing, and the choice is explicit in the preview.
  - 6. A due date change can be absolute or relative to the item's current date, and the preview states which.
  - 7. The limits say that a bulk move of items with different owners keeps each owner, so the folder may hold items owned by several people.
- **Data:** the edit type on the record.
- **API and events:** none.
- **UI:** The three edit types.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-880, PRM-040, PRM-881.
- **Acceptance:**
  - [ ] Three edit types exist.
  - [ ] Shares and permissions are not offered.
  - [ ] Moves check the destination.
  - [ ] The no share test exists.
  - [ ] Label mode is explicit.
  - [ ] Date mode is explicit.
  - [ ] The mixed owner limit is stated.
- **Test plan:** an edit type test, a move test, a preview review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The edit types are Arabic words.

### PRM-883 A bulk edit on items other people are editing

- **Parent / sub-features:** parent PRM-880
- **What it does:** A bulk edit does not lock items, and a person editing one sees the bulk change as a version like any other.
- **Rules and edge cases:**
  - 1. The bulk edit applies as a version per item, with the actor and the bulk record id.
  - 2. An open editor on one of those items gets a notice that the item changed, and their unsaved text is kept (PRM-680).
  - 3. The person can save over the bulk change, which is a normal conflict path (ENC-751).
  - 4. A test asserts that an open editor is told about the change.
  - 5. The bulk edit does not wait for open editors and does not retry on a conflict.
  - 6. The bulk record shows the items that ended in conflict, by id.
  - 7. The limits say that a bulk edit during a busy hour can produce many conflicts, and the product does not schedule around activity.
- **Data:** the conflict ids on the record.
- **API and events:** none.
- **UI:** The notice to the open editor.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-880, PRM-680, ENC-751.
- **Acceptance:**
  - [ ] The edit is a version per item.
  - [ ] An open editor is told.
  - [ ] Saving over it follows the conflict path.
  - [ ] The notice test exists.
  - [ ] No waiting and no retry.
  - [ ] Conflicts are listed by id.
  - [ ] The busy hour limit is stated.
- **Test plan:** a version test, a notice test, a conflict test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-884 A bulk edit that is refused partway

- **Parent / sub-features:** parent PRM-880
- **What it does:** A failure on one item does not roll back the others, and the record lists what changed and what did not.
- **Rules and edge cases:**
  - 1. Each item is applied separately, and a failure on one is recorded and does not stop the rest.
  - 2. The record has a changed count, a skipped count, and a failed count.
  - 3. A failure names the item id and the error code, and no name.
  - 4. A test asserts that a failure on one item leaves the others changed.
  - 5. The person is told once with the three counts, and the undo action covers only the changed items.
  - 6. A failed item is not retried by the product, since a retry could loop on a permission problem.
  - 7. The limits say that a partial edit leaves the workspace in a mixed state, and the counts are the only summary.
- **Data:** the three counts.
- **API and events:** the bulk applied event.
- **UI:** The three counts.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-880, PRM-881, PRM-886.
- **Acceptance:**
  - [ ] Items are applied separately.
  - [ ] Three counts are recorded.
  - [ ] Failures name id and code.
  - [ ] The partial test exists.
  - [ ] One notice with three counts.
  - [ ] No automatic retry.
  - [ ] The mixed state limit is stated.
- **Test plan:** a partial failure test, a counts test, an undo test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The counts use Arabic digits.

### PRM-885 A bulk edit across folders the person does not own

- **Parent / sub-features:** parent PRM-880
- **What it does:** A bulk edit can span folders, and the record names each folder once with the count of items changed in it.
- **Rules and edge cases:**
  - 1. The preview groups items by folder with a count per folder.
  - 2. A folder where the person cannot write any item shows a zero and is excluded from the apply.
  - 3. The record keeps the per folder counts, so a folder owner can see what changed in their folder.
  - 4. A test asserts that a folder with no writable items is excluded.
  - 5. A folder owner is told once when a bulk edit changes items in their folder, with the count.
  - 6. The folder owner cannot undo the edit for their folder alone, since the undo is one record.
  - 7. The limits say that a folder owner has no partial undo, and the whole edit is undone or none of it.
- **Data:** the per folder counts.
- **API and events:** the folder notice event.
- **UI:** The grouped preview.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-880, PRM-040, PRM-886.
- **Acceptance:**
  - [ ] The preview groups by folder.
  - [ ] Zero folders are excluded.
  - [ ] Per folder counts are recorded.
  - [ ] The exclusion test exists.
  - [ ] Folder owners are told once.
  - [ ] No partial undo exists.
  - [ ] The whole edit limit is stated.
- **Test plan:** a grouping test, a notice test, an undo test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-886 Undoing a bulk edit

- **Parent / sub-features:** parent PRM-880
- **What it does:** A bulk edit can be undone within 24 hours, and the undo restores the previous value on each item it changed.
- **Rules and edge cases:**
  - 1. The undo is one action and covers every item the edit changed.
  - 2. An item changed again after the bulk edit is not reverted, since that would erase someone's later work, and the item is counted as kept.
  - 3. The undo is available for 24 hours and then needs a new bulk edit to reverse.
  - 4. A test asserts that an item changed after the edit is kept by the undo.
  - 5. The undo is recorded with the actor, the time, and the two counts, undone and kept.
  - 6. An undo cannot restore a deleted item, since a delete is not a value change.
  - 7. The limits say that a kept item leaves the workspace partly undone, and the counts are the summary.
- **Data:** the undo record.
- **API and events:** the bulk undone event.
- **UI:** The undo action with a countdown.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-880, PRM-884, PRM-380.
- **Acceptance:**
  - [ ] One undo covers the edit.
  - [ ] Later changes are kept.
  - [ ] The window is 24 hours.
  - [ ] The kept test exists.
  - [ ] Two counts are recorded.
  - [ ] Deletes are not restored.
  - [ ] The partial undo limit is stated.
- **Test plan:** an undo test, a kept item test, a window test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The countdown uses Arabic digits.

### PRM-887 A bulk edit that a policy blocks

- **Parent / sub-features:** parent PRM-880
- **What it does:** A workspace policy can refuse a bulk edit above a size, and the refusal names the limit.
- **Rules and edge cases:**
  - 1. The policy sets a maximum item count for a bulk edit, and the default is no maximum.
  - 2. A preview above the limit is refused with a stated error that names the limit.
  - 3. The refusal is recorded, so an admin can see a pattern of attempts.
  - 4. A test asserts that a preview above the policy limit is refused.
  - 5. The policy does not block a smaller edit, and it does not require approval for one.
  - 6. The limit is a count and not a percentage, so it is the same on a large and a small workspace.
  - 7. The limits say that a policy can block legitimate cleanup, and the remedy is a policy change by an admin.
- **Data:** the policy value.
- **API and events:** the preview refused event.
- **UI:** The refusal naming the limit.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-880, PRM-100, PRM-881.
- **Acceptance:**
  - [ ] The policy sets a count limit.
  - [ ] The refusal names the limit.
  - [ ] The refusal is recorded.
  - [ ] The refusal test exists.
  - [ ] Smaller edits are unaffected.
  - [ ] The limit is a count.
  - [ ] The cleanup limit is stated.
- **Test plan:** a policy test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic with Arabic digits.

### PRM-888 A bulk edit on items a person cannot see

- **Parent / sub-features:** parent PRM-880
- **What it does:** A bulk edit never confirms the existence of an item the person cannot see, and a hidden item is not counted in the preview.
- **Rules and edge cases:**
  - 1. The preview runs over items the person can see, so a hidden item never appears and is never counted.
  - 2. A selection built from a shared list includes only the visible items, and the count is the visible count.
  - 3. The product does not report a difference between selected and visible, since that would confirm a hidden item.
  - 4. A test asserts that a preview over a mixed list counts only visible items.
  - 5. An item that becomes hidden between preview and apply is skipped and counted as skipped, per PRM-881.
  - 6. The record never names a hidden item.
  - 7. The limits say that a person may think they edited more than they did, and the count is the honest number.
- **Data:** none new.
- **API and events:** none.
- **UI:** The visible count.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-880, PRM-881, PRM-616.
- **Acceptance:**
  - [ ] The preview covers visible items only.
  - [ ] No difference is reported.
  - [ ] No hidden item is confirmed.
  - [ ] The mixed list test exists.
  - [ ] A newly hidden item is skipped.
  - [ ] The record names no hidden item.
  - [ ] The count limit is stated.
- **Test plan:** a visibility test, a skip test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The count uses Arabic digits.

### PRM-889 What a bulk edit cannot promise

- **Parent / sub-features:** parent PRM-880
- **What it does:** The limits are stated, because a bulk edit looks like one atomic change.
- **Rules and edge cases:**
  - 1. It cannot change permissions or shares, and a bulk share is not offered at any size.
  - 2. It cannot be atomic, since each item is applied separately and a failure leaves a mixed state.
  - 3. It cannot undo an item that changed after it, and the undo keeps that item.
  - 4. It cannot stop a concurrent editor from saving over it.
  - 5. It cannot confirm a hidden item, and its count is the visible count.
  - 6. It cannot run in an archived workspace.
  - 7. Nothing here weakens a permission check, and a conflict between a more powerful bulk action and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the bulk edit help.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-880, PRM-886, PRM-888.
- **Acceptance:**
  - [ ] The no share limit is stated.
  - [ ] The not atomic limit is stated.
  - [ ] The undo limit is stated.
  - [ ] The concurrent editor limit is stated.
  - [ ] The hidden item limit is stated.
  - [ ] The archive limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
