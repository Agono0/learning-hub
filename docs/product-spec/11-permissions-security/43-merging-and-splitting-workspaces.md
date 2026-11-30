# 11.43 Merging and splitting workspaces

Organisations combine and divide, and the permission model has to survive both without granting anyone something new by accident.

### PRM-470 A merge is a join, not a widening

- **Parent / sub-features:** children PRM-471 (conflicts), PRM-472 (people), PRM-473 (audit), PRM-479 (limits)
- **What it does:** Merging one workspace into another brings items and members across, and no person ends up with access they did not have in at least one of the two.
- **Rules and edge cases:**
  - 1. A merge moves the source workspace's items into a single folder in the target, named after the source, so paths do not collide silently.
  - 2. A person in both workspaces keeps the higher of their two roles in the target, and a person in only one keeps what they had.
  - 3. A role that exists in the source but not the target maps to the nearest target role, and the mapping is shown before the merge with a count per mapping.
  - 4. No person gains access to an item they could not read before the merge, even where the target folder is readable by a group they are in.
  - 5. The merge is prepared as a preview that names the item count, the member count, the mappings, and the items that will become readable by more people, which must be zero.
  - 6. A merge requires an owner of both workspaces, and the source owner confirms twice.
  - 7. A merge is one way: the source is archived at the end (PRM-190) and is not a live copy.
- **Data:** a merge job row with the source, the target, the mapping, and the counts.
- **API and events:** a merge endpoint returning a preview then a job id; `workspace.merged` at the end.
- **UI:** The merge wizard with the preview and the two confirmations.
- **Repo placement:** `packages/core/src/permissions/workspace-merge.ts` (new), `packages/core/src/jobs/workspace-merge.ts` (new).
- **Dependencies:** PRM-190, PRM-050, PRM-473.
- **Acceptance:**
  - [ ] Items land in one named folder.
  - [ ] Roles resolve to the higher one.
  - [ ] The mapping is shown with counts.
  - [ ] No person gains item access.
  - [ ] The preview names the four numbers and requires zero widened items.
  - [ ] Both owners confirm, the source twice.
  - [ ] The source is archived.
- **Test plan:** a merge fixture asserting no new item access for any member, a mapping test.
- **Sources:** our design.
- **Baseline:** `[ ]` no merge module exists.
- **Arabic and RTL:** The wizard shows the source name as a proper noun inside Arabic text and the counts in Arabic digits.

### PRM-471 When names collide in a merge

- **Parent / sub-features:** parent PRM-470
- **What it does:** Colliding names are resolved by a stated rule, and nothing is overwritten.
- **Rules and edge cases:**
  - 1. Two items with the same name in the same folder both survive, and the source one gets a suffix with the source workspace's short name.
  - 2. Two folders with the same name are merged only when both are empty; otherwise the source folder keeps its name with the suffix.
  - 3. Two people with the same email address are the same person and are never duplicated.
  - 4. Two groups with the same name stay separate, and the source group gets the suffix.
  - 5. Two share links pointing at different items both survive, and neither is rewritten to point at the other's item.
  - 6. Two labels with the same name map to one label when their consequences match, and stay separate with the suffix when they do not.
  - 7. The merge report lists every renamed item and folder, so a person can find them.
- **Data:** a rename list stored on the merge job.
- **API and events:** the merge report endpoint.
- **UI:** The report with the rename list.
- **Repo placement:** `packages/core/src/permissions/workspace-merge.ts` (new).
- **Dependencies:** PRM-470, PRM-450.
- **Acceptance:**
  - [ ] Same named items both survive with a suffix.
  - [ ] Folders merge only when both are empty.
  - [ ] Same email means the same person.
  - [ ] Groups stay separate with a suffix.
  - [ ] Links are never repointed.
  - [ ] Labels merge only when consequences match.
  - [ ] The report lists every rename.
- **Test plan:** a collision fixture per case, a link integrity test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The suffix uses the workspace short name as a proper noun inside Arabic text.

### PRM-472 People and invitations during a merge

- **Parent / sub-features:** parent PRM-470
- **What it does:** A merge handles pending invitations and suspended members explicitly rather than carrying them across by accident.
- **Rules and edge cases:**
  - 1. A pending invitation in the source is not carried over; the inviter is told and can resend from the target.
  - 2. A suspended member stays suspended in the target, with the reason carried across.
  - 3. A guest in the source becomes a guest in the target with the same end date, and a guest whose grants all ended is not carried over.
  - 4. A machine identity in the source is suspended at the merge and must be re-enabled by its owner, because its scope may not exist in the target.
  - 5. A person who was the only owner of the source and is not a member of the target becomes an owner of the target's merged folder, not of the whole workspace.
  - 6. The merge notice goes to every member of both workspaces, and it says what changed for them in one sentence.
  - 7. A person can object before the merge within a stated window of seven days, and an objection pauses the merge for the owners to resolve.
- **Data:** a carried status per member and a merge notice record.
- **API and events:** the merge endpoint carries the member handling; notices at the preview and at the end.
- **UI:** The member step of the wizard with the four categories.
- **Repo placement:** `packages/core/src/permissions/workspace-merge.ts` (new).
- **Dependencies:** PRM-470, PRM-110, PRM-440.
- **Acceptance:**
  - [ ] Pending invitations are not carried over.
  - [ ] Suspended members stay suspended with the reason.
  - [ ] Guests keep their end date and ended ones drop.
  - [ ] Machine identities are suspended and re-enabled by their owner.
  - [ ] A lone source owner gets folder ownership only.
  - [ ] Every member gets one sentence of what changed.
  - [ ] The seven day objection window exists.
- **Test plan:** a member fixture per category, an objection test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The one sentence notice is Arabic and names the workspace as a proper noun.

### PRM-473 The audit record of a merge

- **Parent / sub-features:** parent PRM-470
- **What it does:** A merge leaves a record that explains, later, why an item is where it is and who could read it before and after.
- **Rules and edge cases:**
  - 1. The merge writes one event with the source, the target, the counts, the mapping, and the two confirming people.
  - 2. Every item that moved carries a moved by merge marker in its history, with the source workspace and the merge id.
  - 3. The audit view filters by merge id and shows the items that moved.
  - 4. The access before and after for each member is stored as a summary, so a reviewer can check the no widening rule without replaying the merge.
  - 5. The record is immutable and appears in the export.
  - 6. The record is kept for the target workspace's retention period, at least 400 days.
  - 7. The record never stores item content, only ids, names, and counts.
- **Data:** a merge event row and a moved by marker on item history.
- **API and events:** the merge event and the item history marker.
- **UI:** The audit view with a merge filter.
- **Repo placement:** `packages/core/src/permissions/workspace-merge.ts` (new), `packages/core/src/permissions/audit.ts`.
- **Dependencies:** PRM-100, PRM-470.
- **Acceptance:**
  - [ ] The event carries all five things.
  - [ ] Every moved item has the marker.
  - [ ] The merge filter works.
  - [ ] The before and after summary is stored.
  - [ ] The record is immutable and exported.
  - [ ] Retention is at least 400 days.
  - [ ] No content is stored.
- **Test plan:** a merge fixture asserting the marker on every item, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no merge event kind.
- **Arabic and RTL:** The marker is a short Arabic phrase after the item name.

### PRM-474 Splitting a workspace

- **Parent / sub-features:** children PRM-475 (people), PRM-476 (links), PRM-479 (limits)
- **What it does:** Splitting takes a folder subtree into a new workspace, and access in the new workspace is decided explicitly rather than copied.
- **Rules and edge cases:**
  - 1. The split names the folder subtree, the new workspace's name, and the people who will be members.
  - 2. Nobody becomes a member of the new workspace by default; the splitter chooses from a list of people who could read the subtree.
  - 3. A person who could read the subtree and is not chosen loses access at the split, and the notice says so.
  - 4. The source workspace keeps everything outside the subtree and loses nothing else.
  - 5. The split preview names the item count, the people chosen, the people losing access, and the links that will stop.
  - 6. The split requires an owner of the source and one confirmation per person losing access, which is a single checkbox that lists them.
  - 7. The split is reversible for 24 hours by an owner of both workspaces, and the reversal restores the original membership exactly.
- **Data:** a split job row with the subtree, the chosen people, and the reversal window.
- **API and events:** a split endpoint with a preview and a job id; `workspace.split`.
- **UI:** The split wizard with the people chooser and the loss list.
- **Repo placement:** `packages/core/src/permissions/workspace-split.ts` (new).
- **Dependencies:** PRM-050, PRM-472.
- **Acceptance:**
  - [ ] Membership is chosen, never copied.
  - [ ] Unchosen readers lose access and are told.
  - [ ] The source keeps everything else.
  - [ ] The preview names the four things.
  - [ ] Losing access needs one confirming checkbox that lists them.
  - [ ] Reversal works for 24 hours and restores membership.
- **Test plan:** a split fixture checking the loss list, a reversal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no split module exists.
- **Arabic and RTL:** The loss list shows names as stored and the count in Arabic digits.

### PRM-475 People after a split

- **Parent / sub-features:** parent PRM-474
- **What it does:** Roles in the new workspace start from a stated default, and nobody inherits an owner role by accident.
- **Rules and edge cases:**
  - 1. The splitter becomes an owner of the new workspace.
  - 2. Every other chosen person starts as a member with read and write on the subtree and no workspace settings access.
  - 3. An owner of the source who is chosen can be made an owner only by an explicit choice in the wizard.
  - 4. A guest who could read the subtree can be chosen, and their guest membership is created in the new workspace with the same end date.
  - 5. A machine identity is not carried; its owner recreates it in the new workspace.
  - 6. Pending invitations for people in the subtree are not carried, and the inviter is told.
  - 7. The split notice goes to everyone in both workspaces, one sentence each, naming what changed for them.
- **Data:** a role assignment per chosen person on the split job.
- **API and events:** the split endpoint carries the role choices.
- **UI:** The role column in the people chooser.
- **Repo placement:** `packages/core/src/permissions/workspace-split.ts` (new).
- **Dependencies:** PRM-474, PRM-110, PRM-440.
- **Acceptance:**
  - [ ] The splitter is an owner.
  - [ ] Others start as members with subtree access only.
  - [ ] Owner roles need an explicit choice.
  - [ ] Guests keep their end date.
  - [ ] Machine identities are not carried.
  - [ ] Pending invitations are not carried.
  - [ ] Everyone gets one sentence.
- **Test plan:** a role fixture per case, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The one sentence notice is Arabic with the workspace name as a proper noun.

### PRM-476 Links and integrations after a split

- **Parent / sub-features:** parent PRM-474; children PRM-290
- **What it does:** Share links and integrations that pointed into the subtree are handled explicitly, because a split can quietly break or quietly keep them working.
- **Rules and edge cases:**
  - 1. A share link to an item in the subtree keeps working after the split, now served by the new workspace, unless the splitter turns it off in the wizard.
  - 2. The wizard shows the count of links that will keep working and the count that will stop.
  - 3. A link's created by name stays the person who made it, even if they are not a member of the new workspace.
  - 4. A webhook subscribed to the source workspace does not fire for the new workspace's items, and the integration owner is told to subscribe again.
  - 5. An API token scoped to the source workspace loses access to the subtree at the split.
  - 6. A machine identity's secret is unaffected but its scope no longer includes the subtree, so its calls fail with a scope message.
  - 7. The split report lists the links kept, the links stopped, and the integrations that need attention.
- **Data:** the link handling choice on the split job.
- **API and events:** the split report endpoint.
- **UI:** The link step of the wizard and the report.
- **Repo placement:** `packages/core/src/permissions/workspace-split.ts` (new).
- **Dependencies:** PRM-290, PRM-474, PRM-132.
- **Acceptance:**
  - [ ] Links keep working by default with an off switch.
  - [ ] Both counts are shown.
  - [ ] The creator name stays.
  - [ ] Webhooks do not cross.
  - [ ] Source scoped tokens lose the subtree.
  - [ ] Machine calls fail with a scope message.
  - [ ] The report lists all three groups.
- **Test plan:** link tests for both choices, a webhook test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The report headings are Arabic and link ids stay left to right.

### PRM-477 Merging and splitting with a legal hold

- **Parent / sub-features:** parent PRM-470; children PRM-370
- **What it does:** A hold blocks a merge or a split of the items it covers, because moving held items changes who can reach them.
- **Rules and edge cases:**
  - 1. A merge that would move a held item is refused, and the refusal names the hold and the item count.
  - 2. A split of a subtree containing a held item is refused for the same reason.
  - 3. The owner can release the hold first, with the hold's own approval rule, and then run the merge or split.
  - 4. A hold applied after a merge covers the items where they now are, with the same hold id.
  - 5. A hold applied after a split stays with the items in the new workspace, and the hold's owner is told where they went.
  - 6. The refusal copy never suggests releasing the hold as the easy path; it names who can decide.
  - 7. The hold record shows the merge or split id when the item moved before the hold, so the history is readable.
- **Data:** a hold check in the merge and split paths.
- **API and events:** a refusal code for held items.
- **UI:** The refusal with the hold name and the item count.
- **Repo placement:** `packages/core/src/permissions/workspace-merge.ts` (new).
- **Dependencies:** PRM-370, PRM-470, PRM-474.
- **Acceptance:**
  - [ ] A held item blocks a merge.
  - [ ] A held item blocks a split.
  - [ ] Release follows the hold's approval rule.
  - [ ] A later hold covers the moved items.
  - [ ] A hold owner is told after a split.
  - [ ] The refusal names who decides.
  - [ ] The hold record shows the move id.
- **Test plan:** refusal tests for both paths, a post merge hold test.
- **Sources:** our design.
- **Baseline:** `[ ]` no holds module exists in the tree.
- **Arabic and RTL:** The refusal names the hold and the count in Arabic.

### PRM-478 Undoing a merge

- **Parent / sub-features:** parent PRM-470
- **What it does:** A merge can be undone within 24 hours, and after that it cannot, and the product says which one applies before the person confirms.
- **Rules and edge cases:**
  - 1. Undo within 24 hours restores the source workspace as a live workspace with its items and members.
  - 2. Items created in the target after the merge stay in the target, and the undo report lists them.
  - 3. Items edited in the target after the merge come back to the source with the edits, and the source version is kept in history.
  - 4. Undo requires an owner of the target and one of the source, and both confirm.
  - 5. After 24 hours the merge is permanent, and the undo action is not shown.
  - 6. A merge of a workspace with more than 50,000 items has no undo, and the preview says so before the merge starts.
  - 7. The undo writes its own audit event linked to the merge id.
- **Data:** an undo window end time on the merge job.
- **API and events:** an undo endpoint and a `workspace.merge_undone` event.
- **UI:** The undo banner with the remaining time.
- **Repo placement:** `packages/core/src/permissions/workspace-merge.ts` (new).
- **Dependencies:** PRM-470, PRM-473.
- **Acceptance:**
  - [ ] Undo works within 24 hours.
  - [ ] New target items stay.
  - [ ] Edited items come back with edits and history.
  - [ ] Both owners confirm.
  - [ ] No undo action after 24 hours.
  - [ ] The 50,000 item case has no undo and says so.
  - [ ] The undo event links to the merge.
- **Test plan:** an undo test with post merge edits, a window test with a fake clock.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The banner shows the remaining time in hours in Arabic digits.

### PRM-479 What merging and splitting cannot guarantee

- **Parent / sub-features:** parent PRM-470
- **What it does:** The limits are stated, because a merge looks tidier than it is.
- **Rules and edge cases:**
  - 1. A merge cannot undo access a person already had, and it cannot revoke a share link someone already opened.
  - 2. A merge cannot deduplicate items with different ids but the same content, so duplicates can survive.
  - 3. A split cannot keep a person's history of access to items they lost; their past actions stay in the source audit log.
  - 4. A split cannot move an item twice in one action, so a subtree with a held item needs two steps.
  - 5. Neither operation can merge two accounts, and a person with two accounts stays two people.
  - 6. Neither operation is a backup, and a merge does not create a copy of the source.
  - 7. Neither operation weakens a permission check, and a conflict between tidiness and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the wizard's last step.
- **Repo placement:** `packages/core/src/permissions/workspace-merge.ts` (new).
- **Dependencies:** PRM-470, PRM-474, PRM-478.
- **Acceptance:**
  - [ ] The access and link limits are stated.
  - [ ] Duplicates are named as possible.
  - [ ] Past audit history stays in the source.
  - [ ] The held item two step case is stated.
  - [ ] Accounts are never merged.
  - [ ] Neither operation is a backup.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a wizard step test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
