# 11.75 A hold that stops deletion

A legal hold is a promise that something will still exist later. These entries say who can place one, what it freezes, and what it does not.

### PRM-790 A hold freezes deletion and nothing else

- **Parent / sub-features:** children PRM-791 (who), PRM-796 (release), PRM-799 (limits)
- **What it does:** A hold on an item or a folder refuses every delete and every retention expiry, and it leaves reading and writing as they were.
- **Rules and edge cases:**
  - 1. The hold row carries the target, the scope, the placer, the time, and a reference line for the matter.
  - 2. A delete of a held item is refused with a stated error naming the hold, and the item stays.
  - 3. A retention rule that would delete a held item is skipped and recorded as skipped, not as done (PRM-430).
  - 4. A test asserts that a delete on a held item leaves it readable.
  - 5. An edit of a held item is allowed, since a hold preserves existence and not content, and the item's versions record the edits.
  - 6. A hold on a folder covers the items in it at the time, and an item added later is covered only when the hold says so.
  - 7. The limits say that a hold cannot recover something deleted before it was placed.
- **Data:** the hold row.
- **API and events:** the hold placed event.
- **UI:** The hold badge on the item and the folder.
- **Repo placement:** `packages/core/src/permissions/hold.ts` (new).
- **Dependencies:** PRM-010, PRM-430, PRM-791.
- **Acceptance:**
  - [ ] The hold row has five fields.
  - [ ] A delete is refused with the hold named.
  - [ ] A skipped retention is recorded as skipped.
  - [ ] The delete test exists.
  - [ ] Editing stays allowed.
  - [ ] New items follow the scope setting.
  - [ ] The earlier delete limit is stated.
- **Test plan:** a delete refusal test, a retention test, an edit test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` lists `PERMISSION_IDS` with no hold state.
- **Arabic and RTL:** The badge is Arabic and the reference line keeps its direction.

### PRM-791 Who can place a hold

- **Parent / sub-features:** parent PRM-790
- **What it does:** A hold is placed by a workspace admin with a second admin's agreement, since a hold blocks other people's cleanup.
- **Rules and edge cases:**
  - 1. Placing a hold needs two admins, and the second one sees the target and the reference before agreeing.
  - 2. A workspace with a single admin can place a hold with a confirmation that states there is no second check, and the record says so.
  - 3. The placer cannot release their own hold alone, which is the same two person rule.
  - 4. A test asserts that a single admin's hold without the confirmation is refused.
  - 5. A hold reference line is required and is at most 120 characters, and it is shown to the admins only.
  - 6. A hold is recorded in the workspace audit and in the item's activity, and the activity line names the reference.
  - 7. The limits say that the second admin check depends on two people being available, and the product does not delay a hold for it.
- **Data:** the two admin names on the hold.
- **API and events:** the hold placed event with both names.
- **UI:** The agreement screen.
- **Repo placement:** `packages/core/src/permissions/hold.ts` (new).
- **Dependencies:** PRM-790, PRM-020, PRM-420.
- **Acceptance:**
  - [ ] Two admins are needed.
  - [ ] A single admin needs a stated confirmation.
  - [ ] Release follows the same rule.
  - [ ] The refusal test exists.
  - [ ] The reference line is required and bounded.
  - [ ] Both audits record it.
  - [ ] The availability limit is stated.
- **Test plan:** a two admin test, a single admin test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The agreement screen is Arabic.

### PRM-792 A hold on one item

- **Parent / sub-features:** parent PRM-790
- **What it does:** A hold on a single item is visible to everyone who can read it, so nobody tries a delete that will fail.
- **Rules and edge cases:**
  - 1. The item shows a hold badge to every reader, and the badge text says deletion is paused and not why.
  - 2. The reference line is shown to admins only, since a matter name can itself be sensitive.
  - 3. A reader can still comment, share within the workspace, and export, and the export carries a line saying the item is held.
  - 4. A test asserts that the badge appears for a reader without the admin role.
  - 5. The badge is not shown in a public link view, since a public reader has no delete to attempt.
  - 6. The hold does not change the item's shares, and a share created after the hold works as before.
  - 7. The limits say that a public link to a held item still serves it, and the hold does not restrict reading.
- **Data:** none new.
- **API and events:** none.
- **UI:** The badge and the export line.
- **Repo placement:** `packages/core/src/permissions/hold.ts` (new).
- **Dependencies:** PRM-790, PRM-040, PRM-029.
- **Acceptance:**
  - [ ] The badge is visible to every reader.
  - [ ] The reference is admins only.
  - [ ] Comments, shares and exports still work.
  - [ ] The reader badge test exists.
  - [ ] A public view has no badge.
  - [ ] Shares are unchanged.
  - [ ] The public link limit is stated.
- **Test plan:** a badge test, an export test, a link test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The badge is Arabic.

### PRM-793 A hold that covers a folder's history

- **Parent / sub-features:** parent PRM-790
- **What it does:** A folder hold can include items that were deleted before it, and it restores them from the delete record within the retention window.
- **Rules and edge cases:**
  - 1. The hold offers an option to restore items deleted in the last 30 days and hold them.
  - 2. A restored item comes back with its versions and its shares, and it is marked as restored by a hold.
  - 3. An item deleted more than 30 days ago is not restored, and the hold screen says how many were skipped.
  - 4. A test asserts that a restored item is readable and held.
  - 5. The restore is recorded with the hold id, so a later reader knows why the item returned.
  - 6. A restore does not re-send share notices, since the shares were never revoked.
  - 7. The limits say that a restore cannot bring back an item whose key was destroyed (ENC-580), and the hold screen says so.
- **Data:** the restore record.
- **API and events:** the item restored event.
- **UI:** The option with a skipped count.
- **Repo placement:** `packages/core/src/permissions/hold.ts` (new).
- **Dependencies:** PRM-790, PRM-430, ENC-580.
- **Acceptance:**
  - [ ] A 30 day restore option exists.
  - [ ] Versions and shares come back.
  - [ ] Older items are skipped and counted.
  - [ ] The restore test exists.
  - [ ] The record names the hold.
  - [ ] No share notices are sent.
  - [ ] The destroyed key limit is stated.
- **Test plan:** a restore test, a skip test, a key test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The skipped count uses Arabic digits.

### PRM-794 A hold on a person's own items

- **Parent / sub-features:** parent PRM-790
- **What it does:** A hold on a person's items blocks their own delete, and the person is told once so they do not think the product is broken.
- **Rules and edge cases:**
  - 1. The person's delete is refused with the same error as anyone else's, and the badge is on the item.
  - 2. They get one line explaining that an admin paused deletion and to contact an admin, without the reference line.
  - 3. The notice is sent once per item and not per attempt.
  - 4. A test asserts that one refusal produces one notice.
  - 5. The person can still move the item within the workspace, since a move is not a delete.
  - 6. The person cannot remove their own access to a held item, so a hold cannot be escaped by leaving the folder.
  - 7. The limits say that a hold on a person's own items can feel like a lockout, and the product has no way to soften it beyond the notice.
- **Data:** the notice state.
- **API and events:** none.
- **UI:** The one line.
- **Repo placement:** `packages/core/src/permissions/hold.ts` (new).
- **Dependencies:** PRM-790, PRM-792, PRM-614.
- **Acceptance:**
  - [ ] The refusal matches everyone else's.
  - [ ] One line without the reference.
  - [ ] One notice per item.
  - [ ] The once test exists.
  - [ ] Moving is allowed.
  - [ ] Leaving the folder is blocked.
  - [ ] The lockout limit is stated.
- **Test plan:** a refusal test, a notice test, a move test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-795 A hold that outlives the workspace

- **Parent / sub-features:** parent PRM-790
- **What it does:** A workspace that is scheduled for deletion waits for its holds, and the deletion screen lists them.
- **Rules and edge cases:**
  - 1. A workspace deletion is refused while a hold exists, and the screen lists the holds with a count.
  - 2. The admins can release the holds and then delete, which is two recorded acts.
  - 3. A hold with no admin left to release it keeps the workspace in a pending deletion state, and support is named as the route.
  - 4. A test asserts that a deletion with a hold is refused.
  - 5. The pending state keeps the workspace readable and does not charge for seats beyond the current month, which the billing page states.
  - 6. The holds list on the deletion screen caps its detail at 20 with a total count.
  - 7. The limits say that a hold can keep a workspace alive indefinitely, and that is the intent.
- **Data:** the pending deletion state.
- **API and events:** the deletion refused event.
- **UI:** The deletion screen with the holds.
- **Repo placement:** `packages/core/src/permissions/hold.ts` (new).
- **Dependencies:** PRM-790, PRM-796, PRM-020.
- **Acceptance:**
  - [ ] Deletion is refused while a hold exists.
  - [ ] Release then delete are two acts.
  - [ ] No admin means a pending state with support named.
  - [ ] The refusal test exists.
  - [ ] Reading works and billing is stated.
  - [ ] The list caps at 20.
  - [ ] The indefinite limit is stated.
- **Test plan:** a deletion test, a pending test, a billing copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen is Arabic.

### PRM-796 Releasing a hold

- **Parent / sub-features:** parent PRM-790
- **What it does:** Releasing a hold unfreezes deletion and leaves a record, and it does not delete anything itself.
- **Rules and edge cases:**
  - 1. Release needs two admins, the same as placing, and the record keeps both names and the time.
  - 2. Release does not delete the held items, and a retention rule that was skipped runs on its next pass.
  - 3. A release of one item from a folder hold is not offered, since a partial release would need its own reason line; the whole hold is released or a new hold is placed on the rest.
  - 4. A test asserts that a release makes the item deletable and deletes nothing.
  - 5. The release is recorded in the item's activity and the workspace audit.
  - 6. A hold released by one admin with the single admin confirmation follows PRM-791.
  - 7. The limits say that a released hold cannot be un-released, and a mistaken release needs a new hold which cannot restore a deleted item.
- **Data:** the released state.
- **API and events:** the hold released event.
- **UI:** The release confirmation.
- **Repo placement:** `packages/core/src/permissions/hold.ts` (new).
- **Dependencies:** PRM-790, PRM-791, PRM-430.
- **Acceptance:**
  - [ ] Release needs two admins.
  - [ ] Nothing is deleted by the release.
  - [ ] A partial release is not offered.
  - [ ] The deletable test exists.
  - [ ] Both records get the release.
  - [ ] The single admin path follows PRM-791.
  - [ ] The no un-release limit is stated.
- **Test plan:** a release test, a retention test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is Arabic.

### PRM-797 A hold and a request to delete personal data

- **Parent / sub-features:** parent PRM-790; children PRM-430
- **What it does:** A request to erase a person's data meets a hold and the product says which wins and why, without hiding either.
- **Rules and edge cases:**
  - 1. The erasure request screen lists the held items that belong to the person, with a count.
  - 2. The erasure is refused for those items while the hold stands, and it proceeds for the rest.
  - 3. The refusal names the hold reference to the admins and not to the requester, who is told that some data is under a hold.
  - 4. A test asserts that an erasure with one held item removes the others and keeps the held one.
  - 5. The requester can be told the hold's existence and the contact route for the holder, which the admins fill in.
  - 6. A released hold lets a later erasure request run, and the request is a new one with a new id.
  - 7. The limits say that the product does not decide whether the hold is lawful, and it reports the state and the decision is the workspace's.
- **Data:** the erasure result per item.
- **API and events:** the erasure partial event.
- **UI:** The result with a count and the contact line.
- **Repo placement:** `packages/core/src/permissions/hold.ts` (new).
- **Dependencies:** PRM-790, PRM-430, PRM-796.
- **Acceptance:**
  - [ ] Held items are listed with a count.
  - [ ] The erasure is partial.
  - [ ] The reference goes to admins only.
  - [ ] The partial test exists.
  - [ ] The contact route is shown to the requester.
  - [ ] A release allows a new request.
  - [ ] The lawfulness limit is stated.
- **Test plan:** a partial erasure test, a notice test, a release test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The result text is Arabic.

### PRM-798 A hold that someone did not know about

- **Parent / sub-features:** parent PRM-790
- **What it does:** A hold appears in one place a person can check, so a failed delete is explainable without asking an admin.
- **Rules and edge cases:**
  - 1. The item's activity shows a hold line with the date, and the reference line is hidden for a non admin.
  - 2. The workspace's holds list shows every hold with target, placer and date, and it is visible to admins only.
  - 3. A reader who hits a refused delete sees a link to the item's activity, so the reason is one click away.
  - 4. A test asserts that the activity shows the hold line to a non admin without the reference.
  - 5. The holds list can be filtered by target and by date, and it caps at 200 rows with a count.
  - 6. A hold that is released stays in the list for 90 days and is marked released.
  - 7. The limits say that a non admin cannot see who placed a hold, and that is deliberate.
- **Data:** none new.
- **API and events:** none.
- **UI:** The activity line and the holds list.
- **Repo placement:** `packages/core/src/permissions/hold.ts` (new).
- **Dependencies:** PRM-790, PRM-792, PRM-420.
- **Acceptance:**
  - [ ] The activity line appears with a date.
  - [ ] The reference is hidden from non admins.
  - [ ] The refusal links to the activity.
  - [ ] The line test exists.
  - [ ] The list filters and caps at 200.
  - [ ] Released holds stay 90 days.
  - [ ] The placer limit is stated.
- **Test plan:** an activity test, a list test, a filter test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The activity line is Arabic.

### PRM-799 What a hold cannot promise

- **Parent / sub-features:** parent PRM-790
- **What it does:** The limits are stated, because a hold is often read as a guarantee of preservation.
- **Rules and edge cases:**
  - 1. It cannot restore an item deleted before the hold was placed beyond the 30 day window.
  - 2. It cannot restore an item whose key was destroyed, since the bytes are unreadable (ENC-580).
  - 3. It cannot stop a reader from exporting or copying a held item, and a hold preserves existence and not secrecy.
  - 4. It cannot keep a public link from serving a held item.
  - 5. It cannot preserve an item on a device that never syncs, since the copy on that device is outside the workspace.
  - 6. It cannot outlast the workspace if every admin releases it, and the release is a recorded act.
  - 7. Nothing here weakens a permission check, and a conflict between a faster cleanup and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the holds help.
- **Repo placement:** `packages/core/src/permissions/hold.ts` (new).
- **Dependencies:** PRM-790, PRM-793, PRM-796.
- **Acceptance:**
  - [ ] The window limit is stated.
  - [ ] The destroyed key limit is stated.
  - [ ] The export limit is stated.
  - [ ] The public link limit is stated.
  - [ ] The unsynced device limit is stated.
  - [ ] The release limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
