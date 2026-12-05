# 11.106 An item that is deleted and then restored

Restoring an item raises the question of who can see it afterward. These entries say what comes back.

### PRM-1098 Restore brings back the old audience, with a check

- **Parent / sub-features:** children PRM-1099, PRM-1100, PRM-1105
- **What it does:** When an item is restored from the trash, its audience is checked again against today's rules before the old access comes back.
- **Rules and edge cases:**
  - 1. Restore never grants more than the item had at the moment of deletion.
  - 2. Each old grant is checked against the current member list, and a removed person's grant does not return.
  - 3. A grant to a group returns only if the group still exists.
  - 4. A test asserts that a person removed after the deletion cannot read the restored item.
  - 5. The restorer sees the list of grants that did not return.
  - 6. A link share does not return, since it needs a fresh decision (ENC-560).
  - 7. The limits say that restore is a safe default and not a perfect copy.
- **Data:** the grant snapshot at deletion.
- **API and events:** item restored event.
- **UI:** The restore dialog.
- **Repo placement:** `packages/core/src/permissions/restore.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1099, PRM-1100, PRM-1105
- **Acceptance:**
  - [ ] Restore grants no more than before.
  - [ ] Removed people do not return.
  - [ ] Missing groups do not return.
  - [ ] The test exists.
  - [ ] The list is shown.
  - [ ] Links do not return.
  - [ ] The limit is stated.
- **Test plan:** a restore test, a removed person test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no restore module exists.
- **Arabic and RTL:** The dialog is Arabic.

### PRM-1099 Who can restore

- **Parent / sub-features:** parent PRM-1098
- **What it does:** Only a person who could delete the item can restore it, and a workspace owner can restore any item.
- **Rules and edge cases:**
  - 1. The restore right follows the delete right on the same item.
  - 2. A person who lost the delete right after deleting cannot restore.
  - 3. A test asserts that a viewer cannot restore an item they cannot delete.
  - 4. A workspace owner can restore items from any member.
  - 5. The restorer is recorded with the time.
  - 6. A restore by someone other than the deleter notifies the deleter.
  - 7. The limits say that trash is visible to those who may restore and not to all.
- **Data:** none new.
- **API and events:** restore denied event.
- **UI:** The trash list.
- **Repo placement:** `packages/core/src/permissions/restore.ts` (new).
- **Dependencies:** PRM-1098, PRM-410
- **Acceptance:**
  - [ ] Restore follows delete.
  - [ ] Lost right blocks restore.
  - [ ] The test exists.
  - [ ] Owners can restore all.
  - [ ] The restorer is recorded.
  - [ ] The deleter is told.
  - [ ] The trash limit is stated.
- **Test plan:** a right test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-1100 A restored item whose folder is gone

- **Parent / sub-features:** parent PRM-1098
- **What it does:** If the item's folder no longer exists, the item returns to a named recovered place and takes that place's audience, not the old one.
- **Rules and edge cases:**
  - 1. The recovered place is a workspace level folder with the owner only audience.
  - 2. An item never returns into a folder the restorer cannot write.
  - 3. A test asserts that the recovered place is owner only.
  - 4. The restorer is told where the item went.
  - 5. Moving it out later follows the normal move rules (PRM-1030 covers the approval step).
  - 6. The old folder's grants are not reapplied, since the folder is gone.
  - 7. The limits say that the item can look lost until someone reads the note.
- **Data:** the recovered place row.
- **API and events:** item recovered event.
- **UI:** The recovered place.
- **Repo placement:** `packages/core/src/permissions/restore.ts` (new).
- **Dependencies:** PRM-1098, PRM-1030
- **Acceptance:**
  - [ ] The place is owner only.
  - [ ] The restorer can write.
  - [ ] The test exists.
  - [ ] The location is told.
  - [ ] Moves follow rules.
  - [ ] Old grants are dropped.
  - [ ] The lost limit is stated.
- **Test plan:** a place test, a move test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The place name is Arabic.

### PRM-1101 Restoring a vault item

- **Parent / sub-features:** parent PRM-1098
- **What it does:** A vault item can be restored only on a device that holds its key, and the permissions part follows the same checks.
- **Rules and edge cases:**
  - 1. A device without the key can list the item as encrypted and cannot restore it.
  - 2. The key check comes before the permission check so that no part of the item is exposed.
  - 3. A test asserts that a restore without the key changes nothing.
  - 4. The restore does not reveal the item's title to a device without the key.
  - 5. A restored vault item keeps its own key and is never re wrapped by restore.
  - 6. The limits say that restore cannot help if every key is gone.
- **Data:** none new.
- **API and events:** vault restore refused event.
- **UI:** The refusal text.
- **Repo placement:** `packages/core/src/permissions/restore.ts` (new).
- **Dependencies:** PRM-1098, ENC-560
- **Acceptance:**
  - [ ] The device needs the key.
  - [ ] The key check is first.
  - [ ] The test exists.
  - [ ] The title stays hidden.
  - [ ] The key is not re wrapped.
  - [ ] The key loss limit is stated.
- **Test plan:** a key test, a hidden title test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-1102 Comments on a restored item

- **Parent / sub-features:** parent PRM-1098
- **What it does:** Comments return with the item and keep their own visibility.
- **Rules and edge cases:**
  - 1. A comment visible to a narrower audience stays narrower after restore.
  - 2. A comment by a removed person stays with its author name as of removal.
  - 3. A test asserts that a private comment does not widen.
  - 4. Mentions in restored comments do not notify again.
  - 5. A comment on an item that could not be restored is kept in the trash with the item.
  - 6. The limits say that comments are part of the item's history and restore keeps history.
- **Data:** none new.
- **API and events:** none.
- **UI:** The comment thread.
- **Repo placement:** `packages/core/src/permissions/restore.ts` (new).
- **Dependencies:** PRM-1098
- **Acceptance:**
  - [ ] Narrow comments stay narrow.
  - [ ] Removed authors keep a name.
  - [ ] The test exists.
  - [ ] No second notice.
  - [ ] Comments stay with the item.
  - [ ] The history limit is stated.
- **Test plan:** a comment test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Author names in Arabic render in order.

### PRM-1103 How long the trash lasts

- **Parent / sub-features:** parent PRM-1098
- **What it does:** The trash keeps items for 30 days, our number, then removes them for good.
- **Rules and edge cases:**
  - 1. The period is per workspace and defaults to 30 days, with a minimum of 7.
  - 2. A hold overrides the period for items under it (PRM-1030 is the approval model, and the hold rules live in the legal hold entries).
  - 3. A test asserts that an item is removed after the period and not before.
  - 4. The removal is final and the grants snapshot goes with it.
  - 5. A notice goes to the deleter three days before removal.
  - 6. The limits say that final removal does not reach backups the service keeps for its own recovery.
- **Data:** the retention setting.
- **API and events:** item purged event.
- **UI:** The retention setting.
- **Repo placement:** `packages/core/src/permissions/restore.ts` (new).
- **Dependencies:** PRM-1098, PRM-1030
- **Acceptance:**
  - [ ] The default is 30 days.
  - [ ] The minimum is 7.
  - [ ] The test exists.
  - [ ] Removal is final.
  - [ ] A notice is sent.
  - [ ] The backup limit is stated.
- **Test plan:** a time test, a hold test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The days are shown in the app locale.

### PRM-1104 Restoring many items at once

- **Parent / sub-features:** parent PRM-1098
- **What it does:** A bulk restore applies the same checks to each item and reports each result.
- **Rules and edge cases:**
  - 1. Each item is checked alone and the result is per item.
  - 2. A failure on one item does not stop the others.
  - 3. A test asserts that a mixed batch restores the allowed items and lists the rest.
  - 4. The batch is capped at 200 items, our number.
  - 5. The summary says how many returned, how many partly, and how many failed.
  - 6. The limits say that a bulk restore can surprise a person with items they forgot.
- **Data:** none new.
- **API and events:** bulk restore event.
- **UI:** The summary view.
- **Repo placement:** `packages/core/src/permissions/restore.ts` (new).
- **Dependencies:** PRM-1098, PRM-1099
- **Acceptance:**
  - [ ] Checks are per item.
  - [ ] Failures do not stop others.
  - [ ] The test exists.
  - [ ] The cap is 200.
  - [ ] The summary has three counts.
  - [ ] The surprise limit is stated.
- **Test plan:** a batch test, a cap test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The summary is Arabic.

### PRM-1105 What restore cannot promise

- **Parent / sub-features:** parent PRM-1098
- **What it does:** Restore states what it cannot do.
- **Rules and edge cases:**
  - 1. Restore cannot return access to people who left.
  - 2. Restore cannot bring back a link share.
  - 3. Restore cannot recall what someone copied before deletion.
  - 4. Restore cannot recover an item after final removal.
  - 5. Restore cannot recover a vault item without its key.
  - 6. Restore cannot make an old state exact when the workspace has changed.
  - 7. The dialog shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The restore dialog.
- **Repo placement:** `packages/core/src/permissions/restore.ts` (new).
- **Dependencies:** PRM-1098
- **Acceptance:**
  - [ ] Six limits are stated.
  - [ ] The dialog shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
