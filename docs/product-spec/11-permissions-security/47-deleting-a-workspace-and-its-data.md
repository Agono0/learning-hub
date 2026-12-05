# 11.47 Deleting a workspace and its data

Deletion is the one action a person cannot check afterwards. These entries say what goes, when, and what a person is told before they press it.

### PRM-510 What deleting a workspace removes

- **Parent / sub-features:** children PRM-511 (grace period), PRM-512 (survivors), PRM-513 (records), PRM-519 (limits)
- **What it does:** Deleting a workspace removes its items, versions, memberships, and settings, and the notice says so in a list rather than a sentence.
- **Rules and edge cases:**
  - 1. The deletion removes items, item versions, comments, folders, memberships, invitations, settings, integrations, and machine identities.
  - 2. It does not remove the people's accounts, their personal workspaces, or their access to other workspaces.
  - 3. It does not remove the workspace's audit log before the retention period ends, and the log is kept with the workspace id only (PRM-513).
  - 4. It removes share links, which stop working at the deletion rather than at a later purge.
  - 5. It removes the workspace's labels and their consequences.
  - 6. The confirmation lists these seven groups with a count for each, so nobody deletes a workspace believing it holds three items.
  - 7. The list is generated from the actual workspace, not from a template, so an empty group shows a zero.
- **Data:** a deletion record with the counts per group.
- **API and events:** a delete endpoint returning a preview then requiring dual control (PRM-500).
- **UI:** The confirmation with the seven groups and counts.
- **Repo placement:** `packages/core/src/permissions/workspace-delete.ts` (new).
- **Dependencies:** PRM-500, PRM-512, PRM-513.
- **Acceptance:**
  - [ ] All seven groups are removed.
  - [ ] Accounts and other workspaces are untouched.
  - [ ] The audit log follows its retention.
  - [ ] Links stop at the deletion.
  - [ ] Labels are removed.
  - [ ] The confirmation lists seven counts.
  - [ ] Counts come from the workspace.
- **Test plan:** a deletion fixture asserting each group is gone, a link test.
- **Sources:** our design.
- **Baseline:** `[ ]` no workspace deletion module exists.
- **Arabic and RTL:** The seven group names have Arabic labels and the counts use Arabic digits.

### PRM-511 The grace period and the undo

- **Parent / sub-features:** parent PRM-510
- **What it does:** A deleted workspace is recoverable for 30 days, and the recovery is a real restore rather than a partial one.
- **Rules and edge cases:**
  - 1. The workspace enters a deleted state for 30 days, and its items are unreachable by everyone including owners.
  - 2. Any owner can restore it within the window in one action, and the restore brings back items, memberships, labels, and links.
  - 3. Links that were revoked during the window stay revoked after a restore, because a revocation is a decision.
  - 4. A restore does not bring back people who left or were removed before the deletion.
  - 5. The restore sends a notice to every former member saying the workspace is back, once.
  - 6. After 30 days the purge is permanent, and the purge date is shown in the deleted state.
  - 7. A person can request an earlier purge, and it needs dual control like the deletion itself.
- **Data:** a deleted at time and a purge at time on the workspace row.
- **API and events:** restore and purge endpoints; `workspace.deleted` and `workspace.restored`.
- **UI:** The deleted state with the purge date and the restore action.
- **Repo placement:** `packages/core/src/permissions/workspace-delete.ts` (new).
- **Dependencies:** PRM-510, PRM-500, PRM-260.
- **Acceptance:**
  - [ ] The window is 30 days and access is closed.
  - [ ] Restore is one action and brings back the four things.
  - [ ] Revoked links stay revoked.
  - [ ] Departed people are not restored.
  - [ ] Every former member gets one notice.
  - [ ] The purge date is shown.
  - [ ] Early purge needs dual control.
- **Test plan:** a restore fixture test, a fake clock purge test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The purge date renders in the reader's timezone with the date written out.

### PRM-512 What survives a purge

- **Parent / sub-features:** parent PRM-510
- **What it does:** A short list survives a purge, and each item on it has a reason a person can read.
- **Rules and edge cases:**
  - 1. The audit log survives to the end of its retention, with the workspace id and no item content.
  - 2. Billing records survive as the operator's financial records, and they hold no item content.
  - 3. A legal hold that is still open blocks the purge entirely, and the deletion confirmation says so before the person starts.
  - 4. A security investigation record survives, with ids and decisions and no content.
  - 5. Backups roll off on their own schedule, which is stated as a maximum number of days, and the purge notice names it.
  - 6. Nothing else survives: no items, versions, comments, labels, memberships, or links.
  - 7. The list of survivors is shown in the confirmation and again in the purge notice, so the two moments agree.
- **Data:** the survivors list in code, with a reason per entry.
- **API and events:** none.
- **UI:** The survivors list in the confirmation and the notice.
- **Repo placement:** `packages/core/src/permissions/workspace-delete.ts` (new).
- **Dependencies:** PRM-510, PRM-370, PRM-100.
- **Acceptance:**
  - [ ] The audit log survives to retention.
  - [ ] Billing records survive with no content.
  - [ ] An open hold blocks the purge.
  - [ ] The investigation record survives with ids only.
  - [ ] The backup roll off maximum is stated.
  - [ ] Nothing else survives.
  - [ ] The two lists match.
- **Test plan:** a purge fixture test, a hold blocking test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each survivor entry has a one line Arabic reason.

### PRM-513 The audit record of the deletion itself

- **Parent / sub-features:** parent PRM-510; children PRM-100
- **What it does:** The deletion is recorded with both people who approved it, and the record outlives the workspace.
- **Rules and edge cases:**
  - 1. The record carries the workspace id, the name, the two approving people, the counts per group, and both timestamps.
  - 2. The record is written before the purge runs, so a crash does not lose it.
  - 3. The record survives the workspace, and it is readable by the operator's support with an audit reason, not by former members.
  - 4. A restore writes its own record linked to the deletion.
  - 5. The record never contains item names, titles, or content, only counts.
  - 6. The record is kept for the operator's retention period, at least 400 days.
  - 7. The record is included in a data request from a former member only as the fact that the workspace was deleted, not the counts.
- **Data:** a deletion record table independent of the workspace table.
- **API and events:** a support read endpoint with a reason field.
- **UI:** The deletion record in the support view.
- **Repo placement:** `packages/core/src/permissions/workspace-delete.ts` (new).
- **Dependencies:** PRM-100, PRM-510, PRM-500.
- **Acceptance:**
  - [ ] All six fields are recorded.
  - [ ] The record is written before the purge.
  - [ ] It survives and is support readable with a reason.
  - [ ] Restore records link to it.
  - [ ] No titles or content.
  - [ ] Retention is at least 400 days.
  - [ ] A former member sees only the fact.
- **Test plan:** a purge and read test, a data request test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The support view shows the workspace name as stored and the dates in the reader's timezone.

### PRM-514 Deleting a personal workspace

- **Parent / sub-features:** parent PRM-510
- **What it does:** A personal workspace is deleted with the account, and the person is told what they will lose before they confirm.
- **Rules and edge cases:**
  - 1. A personal workspace cannot be deleted alone while the account exists; the account deletion path handles it.
  - 2. The account deletion confirmation lists the personal workspace's item count and the workspaces the person will leave.
  - 3. Leaving a team workspace on account deletion follows the ownership rules, and an owner who is the last owner must transfer first (PRM-130).
  - 4. The account deletion has a 30 day grace, matching the workspace grace, and the restore brings back the personal workspace and the memberships.
  - 5. Items the person created in team workspaces stay in those workspaces and are attributed to a former member.
  - 6. The person is told that a shared link they created stops working at the purge, not at the deletion.
  - 7. The account deletion cannot proceed while the person is the last owner of a team workspace, and the message names the workspace.
- **Data:** the account deletion record with the workspace counts.
- **API and events:** the account delete endpoint with the preview.
- **UI:** The account deletion confirmation with the two lists.
- **Repo placement:** `packages/core/src/permissions/account-delete.ts` (new).
- **Dependencies:** PRM-130, PRM-510, PRM-460.
- **Acceptance:**
  - [ ] A personal workspace is deleted with the account only.
  - [ ] The confirmation lists items and memberships.
  - [ ] The last owner rule is enforced with a named workspace.
  - [ ] The 30 day grace applies.
  - [ ] Team items stay with a former member label.
  - [ ] The link timing is stated.
  - [ ] The block on last owners is enforced.
- **Test plan:** handler tests for the last owner case, a restore test.
- **Sources:** our design.
- **Baseline:** `[ ]` no account deletion module exists.
- **Arabic and RTL:** The confirmation lists names as stored and counts in Arabic digits.

### PRM-515 Deleting items, not the workspace

- **Parent / sub-features:** parent PRM-510; children PRM-130
- **What it does:** Deleting an item is a different action from deleting a workspace, and the two confirmations never look the same.
- **Rules and edge cases:**
  - 1. Deleting an item moves it to the trash, where it stays for 30 days and can be restored by anyone with write access.
  - 2. An owner can purge the trash early, and a purge needs dual control (PRM-500).
  - 3. Deleting an item that others can read shows the number of people who will lose access, before the confirm.
  - 4. Deleting an item does not delete its share links silently; the links stop and the owner sees a count of stopped links.
  - 5. A deleted item's versions go with it, and the restore brings them back within the trash window.
  - 6. A deleted item under legal hold cannot be purged, and the trash shows the hold.
  - 7. The trash is per workspace, and a person cannot see the trash of a workspace they are not in.
- **Data:** a trashed at time per item and a purge record.
- **API and events:** delete, restore, purge endpoints.
- **UI:** The trash view with the restore and purge actions.
- **Repo placement:** `packages/core/src/permissions/item-delete.ts` (new).
- **Dependencies:** PRM-130, PRM-500, PRM-370.
- **Acceptance:**
  - [ ] Trash lasts 30 days with restore.
  - [ ] Early purge needs dual control.
  - [ ] The affected people count shows first.
  - [ ] Stopped links are counted.
  - [ ] Versions restore with the item.
  - [ ] A hold blocks purge.
  - [ ] Trash is per workspace.
- **Test plan:** handler tests per action, a hold test.
- **Sources:** our design.
- **Baseline:** `[ ]` no item deletion module exists.
- **Arabic and RTL:** The trash view rows show titles as stored and the dates in the reader's timezone.

### PRM-516 Deletion and people who are not members

- **Parent / sub-features:** parent PRM-510; children PRM-290
- **What it does:** A person outside the workspace who had a link or a guest membership is not left with a working route after a deletion.
- **Rules and edge cases:**
  - 1. Every share link stops at the deletion, and a visitor sees a plain page that says the link is no longer available, with no workspace name.
  - 2. A guest's membership ends at the deletion, and the guest is told once that the workspace was removed.
  - 3. A guest who was in the middle of an edit loses the edit, and the notice says so plainly.
  - 4. A link's password is not needed after the deletion, because the link is gone.
  - 5. An integration that subscribed to the workspace stops receiving events, and the integration owner is told.
  - 6. A person who downloaded a file before the deletion keeps the file, which is outside the product's reach, and the deletion notice says so to the owners.
  - 7. The plain page for a dead link never reveals whether the workspace existed, so a stranger learns nothing.
- **Data:** none new.
- **API and events:** link and integration termination at the deletion.
- **UI:** The plain dead link page and the guest notice.
- **Repo placement:** `packages/core/src/permissions/workspace-delete.ts` (new).
- **Dependencies:** PRM-290, PRM-110, PRM-510.
- **Acceptance:**
  - [ ] Links stop and show a plain page.
  - [ ] Guest memberships end with one notice.
  - [ ] The lost edit is stated.
  - [ ] No password is needed after.
  - [ ] Integrations stop and are told.
  - [ ] Downloaded files are named as outside.
  - [ ] The dead page reveals nothing.
- **Test plan:** a link test after deletion, a guest notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The dead link page is one Arabic sentence with no name.

### PRM-517 Deletion with an open legal hold

- **Parent / sub-features:** parent PRM-510; children PRM-370
- **What it does:** A hold stops a workspace deletion at the confirmation, before anyone approves it.
- **Rules and edge cases:**
  - 1. The delete action is refused at the first step when any item in the workspace is under an open hold, and the message names the hold and the item count.
  - 2. The refusal names who can release the hold, and it is not the person attempting the deletion unless they hold that role.
  - 3. The hold release itself follows its own approval rule and its own record.
  - 4. A hold applied while a deletion request is pending blocks the approval, and the pending request is cancelled.
  - 5. The deletion record shows that a hold was released before it, with the hold id, so the sequence is readable.
  - 6. A workspace with a hold still allows every other action, including archiving.
  - 7. The refusal copy never presents releasing the hold as the quick way forward, only as a decision someone else makes.
- **Data:** the hold id on the deletion record.
- **API and events:** a refusal code for held workspaces.
- **UI:** The refusal with the hold name and the count.
- **Repo placement:** `packages/core/src/permissions/workspace-delete.ts` (new).
- **Dependencies:** PRM-370, PRM-510, PRM-512.
- **Acceptance:**
  - [ ] Deletion is refused at the first step.
  - [ ] The refusal names the holder role.
  - [ ] Release follows its own rule.
  - [ ] A later hold cancels a pending request.
  - [ ] The deletion record shows the hold id.
  - [ ] Archiving still works.
  - [ ] No quick way wording.
- **Test plan:** refusal tests for both orders of events, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no holds module exists in the tree.
- **Arabic and RTL:** The refusal names the hold and the count in Arabic.

### PRM-518 Telling people before it happens

- **Parent / sub-features:** parent PRM-510
- **What it does:** Everyone who will lose access hears about it before the purge, with enough time to act.
- **Rules and edge cases:**
  - 1. Every member and guest gets a notice at the deletion and again 7 days before the purge.
  - 2. The notice says what they will lose, in one sentence, and offers a way to copy what they need while the workspace is deleted and unreachable.
  - 3. The copy route is an export request that an owner can approve during the grace period, and it respects labels (PRM-453).
  - 4. The notice never says the workspace will be restored, because most deletions are not restored.
  - 5. A person who was removed before the deletion is not notified, because they already lost access.
  - 6. The notices are not sent to a person who has turned off workspace notifications but not security ones, and the security notice class covers this.
  - 7. The owner who requested the deletion gets a copy of both notices, so they know what their team was told.
- **Data:** a notice record per person per stage.
- **API and events:** the export request during grace.
- **UI:** The notice with the copy route.
- **Repo placement:** `packages/core/src/permissions/workspace-delete.ts` (new).
- **Dependencies:** PRM-510, PRM-511, PRM-453.
- **Acceptance:**
  - [ ] Two notices per person.
  - [ ] The notice says what is lost in one sentence.
  - [ ] The export route exists and respects labels.
  - [ ] No restoration promise.
  - [ ] Removed people are not notified.
  - [ ] Security notice class applies.
  - [ ] The requester gets both notices.
- **Test plan:** a notice timing test with a fake clock, an export approval test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The one sentence is Arabic and the dates render in the reader's timezone.

### PRM-519 What deletion cannot promise

- **Parent / sub-features:** parent PRM-510
- **What it does:** The limits are stated, because deletion is the promise people check hardest.
- **Rules and edge cases:**
  - 1. Deletion cannot reach a copy someone downloaded, printed, or screenshotted before the purge.
  - 2. It cannot remove data from a backup before the backup rolls off, and the notice names the maximum days.
  - 3. It cannot remove records the operator must keep, such as billing and the audit log within retention.
  - 4. It cannot be undone after the purge, and no support path restores it.
  - 5. It cannot delete a former member's account or their copy of anything they exported.
  - 6. It cannot proceed while a legal hold is open, and no approval overrides that.
  - 7. Nothing here weakens encryption, and a conflict between deletion speed and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the deletion confirmation help.
- **Repo placement:** `packages/core/src/permissions/workspace-delete.ts` (new).
- **Dependencies:** PRM-510, PRM-512, PRM-517.
- **Acceptance:**
  - [ ] The copy limit is stated.
  - [ ] The backup maximum is stated.
  - [ ] Kept records are named.
  - [ ] No restore after purge.
  - [ ] Former members' accounts are untouched.
  - [ ] The hold block is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a confirmation render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
