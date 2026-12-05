# 11.100 A workspace that merges into another

Two workspaces become one. These entries say what happens to grants, items, guests, and records.

### PRM-1040 A merge names a source and a target

- **Parent / sub-features:** children PRM-1041 (merge), PRM-1046 (record), PRM-1049 (limits)
- **What it does:** A merge moves every item and member from one workspace into another, and the source workspace ends.
- **Rules and edge cases:**
  - 1. Both workspaces' owners confirm, and the target's owner confirms that they accept the members and items.
  - 2. The merge screen names the member count, the guest count, the item count, and the storage of each side.
  - 3. A test asserts that both owners must confirm.
  - 4. The source workspace's name is kept as a label on its folders, so a person can tell where an item came from (PRM-1043).
  - 5. The source ends read only for seven days before it is removed, which is our number, and the owner can cancel in that period.
  - 6. A merge is refused when the target's plan cannot hold the combined storage, and the line names the shortfall.
  - 7. The limits say that a merge is one direction and the product does not split it back apart.
- **Data:** the merge record.
- **API and events:** the merge started event.
- **UI:** The merge screen.
- **Repo placement:** `packages/core/src/permissions/merge.ts` (new).
- **Dependencies:** PRM-010, PRM-1000, PRM-1041.
- **Acceptance:**
  - [ ] Both owners confirm.
  - [ ] Four counts are named.
  - [ ] The confirmation test exists.
  - [ ] The source name is kept as a label.
  - [ ] Seven days read only.
  - [ ] A storage shortfall refuses.
  - [ ] The one direction limit is stated.
- **Test plan:** a confirmation test, a storage test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no merge path.
- **Arabic and RTL:** The screen is Arabic.

### PRM-1041 What a merge does to roles

- **Parent / sub-features:** parent PRM-1040
- **What it does:** A member of both workspaces keeps the higher of their two roles, and a member of one keeps their role as it was.
- **Rules and edge cases:**
  - 1. The role comparison uses the workspace's own role order, per the role rule (PRM-430).
  - 2. A person who was an owner in the source becomes an admin in the target, since the target has one owner (PRM-1005).
  - 3. A test asserts that a dual member keeps the higher role.
  - 4. The merge screen lists every person whose role changes, so a person can object before the merge.
  - 5. An objection from a person whose role drops holds the merge until the owners answer it.
  - 6. A guest in the source becomes a guest in the target, and a guest in both keeps the wider item set (PRM-802).
  - 7. The limits say that a merge can lower a person's role, and the listed changes are the warning.
- **Data:** the role change list.
- **API and events:** none.
- **UI:** The change list.
- **Repo placement:** `packages/core/src/permissions/merge.ts` (new).
- **Dependencies:** PRM-1040, PRM-430, PRM-1005.
- **Acceptance:**
  - [ ] The higher role wins.
  - [ ] A source owner becomes an admin.
  - [ ] The dual member test exists.
  - [ ] Every change is listed.
  - [ ] An objection holds the merge.
  - [ ] Guests merge by item set.
  - [ ] The lower role limit is stated.
- **Test plan:** a role test, an objection test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1042 What a merge does to item grants

- **Parent / sub-features:** parent PRM-1040
- **What it does:** Item grants that named a person survive, and folder grants become the target's folder grants on the moved folders.
- **Rules and edge cases:**
  - 1. A grant made directly on an item keeps its person and its role.
  - 2. A folder's grants become grants on the moved folder, so the folder's audience is unchanged in membership.
  - 3. A test asserts that a direct item grant survives a merge.
  - 4. A link that pointed at a source item keeps working, since the item id does not change (ENC-560).
  - 5. A guest grant on a source folder becomes a guest grant on the moved folder, with the guest's snapshot rule unchanged (PRM-802).
  - 6. A grant that named a person who is not merged, because they were removed during the merge, is dropped with a recorded line.
  - 7. The limits say that a merge preserves audiences and does not recheck them, and the owners' confirmation is the check.
- **Data:** none new.
- **API and events:** none.
- **UI:** The item's audience.
- **Repo placement:** `packages/core/src/permissions/merge.ts` (new).
- **Dependencies:** PRM-1040, PRM-050, ENC-560.
- **Acceptance:**
  - [ ] Direct grants survive.
  - [ ] Folder grants move with the folder.
  - [ ] The survival test exists.
  - [ ] Links keep working.
  - [ ] Guest grants keep their rule.
  - [ ] A dropped grant is recorded.
  - [ ] The no recheck limit is stated.
- **Test plan:** a grant test, a link test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The audience is Arabic.

### PRM-1043 A folder name that collides in a merge

- **Parent / sub-features:** parent PRM-1040
- **What it does:** A source folder whose name matches a target folder is merged into it only when the owner chooses, and otherwise it is renamed with the source label.
- **Rules and edge cases:**
  - 1. The merge screen lists every name collision and offers merge, rename, or keep both.
  - 2. Merge into the existing folder applies that folder's grants to the moved items, which is a stated audience change.
  - 3. A test asserts that a rename keeps the source's grants.
  - 4. The rename adds the source workspace's label in parentheses.
  - 5. Keep both renames the source folder with a number suffix.
  - 6. A collision on more than twenty folders needs the choices in a file, since a screen of twenty is not readable.
  - 7. The limits say that a merge into an existing folder widens an audience, and the choice is the owner's.
- **Data:** the collision choices.
- **API and events:** none.
- **UI:** The collision list.
- **Repo placement:** `packages/core/src/permissions/merge.ts` (new).
- **Dependencies:** PRM-1040, PRM-1042, PRM-050.
- **Acceptance:**
  - [ ] Three choices are offered.
  - [ ] Merging widens the audience.
  - [ ] The rename test exists.
  - [ ] The label is added.
  - [ ] Keep both adds a suffix.
  - [ ] Twenty or more uses a file.
  - [ ] The owner choice limit is stated.
- **Test plan:** a collision test, a rename test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1044 A merge that fails partway

- **Parent / sub-features:** parent PRM-1040
- **What it does:** A merge that stops partway leaves the source intact and reports what moved, since a half moved workspace is worse than a failed one.
- **Rules and edge cases:**
  - 1. The merge runs in stages, and each stage records what it moved.
  - 2. A failure stops the merge and leaves the source readable, with the moved items marked so a person can see them in both places.
  - 3. A test asserts that a failed merge leaves the source readable.
  - 4. The retry resumes from the first unfinished stage, and it does not move an item twice.
  - 5. The report names the stage that failed and the count it reached.
  - 6. The source stays read only during a failed merge, so a person cannot create an item the merge would miss.
  - 7. The limits say that a partial merge is a state a person can see, and the source label on moved items is how.
- **Data:** the stage records.
- **API and events:** the merge failed event.
- **UI:** The report.
- **Repo placement:** `packages/core/src/permissions/merge.ts` (new).
- **Dependencies:** PRM-1040, PRM-1043, PRM-460.
- **Acceptance:**
  - [ ] Stages are recorded.
  - [ ] The source stays readable.
  - [ ] The failure test exists.
  - [ ] A retry resumes.
  - [ ] The report names the stage.
  - [ ] The source is read only.
  - [ ] The partial state limit is stated.
- **Test plan:** a failure test, a resume test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The report is Arabic.

### PRM-1045 A merge that a person can leave before it lands

- **Parent / sub-features:** parent PRM-1040
- **What it does:** A member can leave the source workspace before the merge and keep nothing from it, and the merge screen says so.
- **Rules and edge cases:**
  - 1. The merge screen tells members that leaving before the merge means their source access ends and no target access follows.
  - 2. The notice goes to every member once, at the start of the seven day read only period.
  - 3. A test asserts that the notice is sent once.
  - 4. A person who leaves keeps their own items' authorship and their audit lines (PRM-1012).
  - 5. A person who stays keeps their role per the role rule (PRM-1041).
  - 6. An owner cannot leave during a merge, since the merge needs their confirmation.
  - 7. The limits say that a merge changes a person's membership without their agreement, and leaving is the only way out.
- **Data:** none new.
- **API and events:** the merge announced event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/permissions/merge.ts` (new).
- **Dependencies:** PRM-1040, PRM-1041, PRM-1012.
- **Acceptance:**
  - [ ] The notice explains leaving.
  - [ ] One notice is sent.
  - [ ] The notice test exists.
  - [ ] Authorship and audit lines stay.
  - [ ] Staying keeps the role.
  - [ ] An owner cannot leave.
  - [ ] The without agreement limit is stated.
- **Test plan:** a notice test, a leaving test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-1046 The record of a merge

- **Parent / sub-features:** parent PRM-1040
- **What it does:** The record keeps both workspaces, the owners' confirmations, the counts, the role changes, and the outcome, and both owners read it.
- **Rules and edge cases:**
  - 1. The record has both workspace ids and names, the two confirmations with times, the four counts, the role changes, and the outcome.
  - 2. The target's owner reads the record after the source is removed, and the source's owner reads a copy that is kept with their account.
  - 3. A test asserts that the source owner can still read the record after the source is gone.
  - 4. The audit log gets one line for the start and one for the completion, in both workspaces (PRM-460).
  - 5. The record is kept for three years, which is our number.
  - 6. The record holds ids and counts and no item text.
  - 7. The limits say that the record is the only account of a merge after the source is gone, and the copy with the source owner is why it is kept twice.
- **Data:** the merge record.
- **API and events:** none.
- **UI:** The record view.
- **Repo placement:** `packages/core/src/permissions/merge.ts` (new).
- **Dependencies:** PRM-1040, PRM-460, PRM-1041.
- **Acceptance:**
  - [ ] Six kinds of fact are recorded.
  - [ ] Both owners read it.
  - [ ] The source owner test exists.
  - [ ] Two audit lines in each workspace.
  - [ ] Three years is stated.
  - [ ] No item text is stored.
  - [ ] The only account limit is stated.
- **Test plan:** a record test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The view is Arabic.

### PRM-1047 A merge of a workspace that holds a vault

- **Parent / sub-features:** parent PRM-1040; children ENC-560
- **What it does:** A merge moves the workspace's vault items' grants and does not move any key, since a vault is the person's and not the workspace's.
- **Rules and edge cases:**
  - 1. Vault items stay with their owners' vaults, and only their workspace grants change (PRM-1042).
  - 2. A workspace recovery share is reissued for the target's custodians, and the source's share is destroyed (ENC-791).
  - 3. A test asserts that no key material moves in a merge.
  - 4. The reissue needs each new custodian's acceptance, so a merge can leave the target without a full custodian set.
  - 5. The merge screen names the custodian gap, so an owner can act before the merge.
  - 6. The old share's destruction is recorded with the time.
  - 7. The limits say that a merge can leave a workspace with fewer custodians, and the gap line is the warning.
- **Data:** none new.
- **API and events:** the recovery share reissued event.
- **UI:** The custodian gap line.
- **Repo placement:** `packages/core/src/permissions/merge.ts` (new).
- **Dependencies:** PRM-1040, ENC-791, PRM-1042.
- **Acceptance:**
  - [ ] No key material moves.
  - [ ] The share is reissued.
  - [ ] The key test exists.
  - [ ] New custodians accept.
  - [ ] The gap is named.
  - [ ] The destruction is recorded.
  - [ ] The gap limit is stated.
- **Test plan:** a key scan test, a reissue test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1048 A merge that the target's owner cancels

- **Parent / sub-features:** parent PRM-1040
- **What it does:** The target's owner can cancel during the read only period, and moved items return to the source.
- **Rules and edge cases:**
  - 1. The cancel is available to both owners until the source is removed.
  - 2. A cancel after items moved returns them to the source, since the source is still readable.
  - 3. A test asserts that a cancel returns moved items.
  - 4. A role change applied by the merge is reversed, and a person's own role is restored from the record.
  - 5. A grant made in the target on a moved item after the merge stays with the item, and the source's item keeps it too, since a grant is on the item.
  - 6. The cancel is recorded with both owners' times.
  - 7. The limits say that a cancel is possible only while the source exists, and the seven days are the window.
- **Data:** none new.
- **API and events:** the merge cancelled event.
- **UI:** The cancel action.
- **Repo placement:** `packages/core/src/permissions/merge.ts` (new).
- **Dependencies:** PRM-1040, PRM-1046, PRM-1042.
- **Acceptance:**
  - [ ] Both owners can cancel.
  - [ ] Items return.
  - [ ] The return test exists.
  - [ ] Roles are restored.
  - [ ] Item grants stay with the item.
  - [ ] The cancel is recorded.
  - [ ] The window limit is stated.
- **Test plan:** a cancel test, a role test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The action is Arabic.

### PRM-1049 What a merge cannot promise

- **Parent / sub-features:** parent PRM-1040
- **What it does:** The limits are stated, because a merge feels like tidying up.
- **Rules and edge cases:**
  - 1. It cannot keep a person's role exactly as it was when they held a higher role in the source.
  - 2. It cannot preserve two workspaces' audiences when a folder collision is merged into one folder.
  - 3. It cannot be split back apart, and the source is removed after seven days.
  - 4. It cannot move key material, and a custodian gap can remain.
  - 5. It cannot finish a partial merge without a retry, and the source stays read only until then.
  - 6. It cannot keep a member who leaves before the merge in the target.
  - 7. Nothing here weakens a permission check, and a conflict between a tidy merge and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the merge help.
- **Repo placement:** `packages/core/src/permissions/merge.ts` (new).
- **Dependencies:** PRM-1040, PRM-1041, PRM-1043.
- **Acceptance:**
  - [ ] The role limit is stated.
  - [ ] The audience limit is stated.
  - [ ] The one direction limit is stated.
  - [ ] The key limit is stated.
  - [ ] The partial merge limit is stated.
  - [ ] The leaving limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
