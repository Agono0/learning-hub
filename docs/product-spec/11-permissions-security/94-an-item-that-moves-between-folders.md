# 11.94 An item that moves between folders

A move changes where an item lives and therefore who can read it. These entries say what a move does to grants.

### PRM-980 A move rechecks access on both sides

- **Parent / sub-features:** children PRM-981 (right), PRM-985 (record), PRM-989 (limits)
- **What it does:** Moving an item needs the manage grant on the item and the create grant on the destination, and it rechecks both in one step.
- **Rules and edge cases:**
  - 1. The mover needs the item's manage grant and the destination folder's write grant.
  - 2. The move applies the destination's folder grants, so a person who could read the item in the old folder may lose access (PRM-050).
  - 3. A test asserts that a move changes who can read the item.
  - 4. The move is refused when either grant is missing, with the missing one named.
  - 5. The move does not copy the item, so its id, comments, and version stay.
  - 6. A move into a folder the person cannot read is refused, since the mover would lose their own access.
  - 7. The limits say that a move can silently remove a colleague's access, and the confirmation names the people who will lose it.
- **Data:** none new.
- **API and events:** the item moved event.
- **UI:** The confirmation with the affected people.
- **Repo placement:** `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-010, PRM-050, PRM-981.
- **Acceptance:**
  - [ ] Two grants are required.
  - [ ] Destination grants apply.
  - [ ] The access change test exists.
  - [ ] The missing grant is named.
  - [ ] The id and comments stay.
  - [ ] A blind destination is refused.
  - [ ] The confirmation names the affected people.
- **Test plan:** a grant test, an access test, a confirmation test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no move path.
- **Arabic and RTL:** The confirmation is Arabic.

### PRM-981 A move that a person cannot undo

- **Parent / sub-features:** parent PRM-980
- **What it does:** A move is undoable for a stated period by the mover, and the undo restores the previous folder and its grants.
- **Rules and edge cases:**
  - 1. The mover can undo the move for seven days, which is our number, and the undo appears in the item's own menu.
  - 2. The undo restores the item to the previous folder, and the destination's grants stop applying.
  - 3. A grant made directly on the item during the seven days stays, since it was not a folder grant.
  - 4. A test asserts that an undo restores the previous folder's access.
  - 5. An undo is refused when the previous folder was deleted, with a stated line.
  - 6. A second move in the same period replaces the undo target with the folder before the second move, since that is what a person means by undo.
  - 7. The limits say that an undo does not restore a comment or an edit made after the move, since those are the item's own history.
- **Data:** the previous folder id and the move time.
- **API and events:** the move undone event.
- **UI:** The undo action.
- **Repo placement:** `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-980, PRM-050, PRM-460.
- **Acceptance:**
  - [ ] Seven days is stated.
  - [ ] The previous folder is restored.
  - [ ] Direct grants stay.
  - [ ] The undo test exists.
  - [ ] A deleted folder refuses the undo.
  - [ ] A second move updates the target.
  - [ ] The history limit is stated.
- **Test plan:** an undo test, a direct grant test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The action is Arabic.

### PRM-982 A move by someone with only write access

- **Parent / sub-features:** parent PRM-980
- **What it does:** A person with write access but not manage cannot move an item, since a move changes its audience.
- **Rules and edge cases:**
  - 1. The move action needs the manage grant, which write does not include.
  - 2. The move is not offered to a writer, and a direct call is refused.
  - 3. A test asserts that a writer cannot move an item.
  - 4. A writer can ask the owner, and the request carries the destination.
  - 5. The refusal names manage as the missing grant, per the stated error rule (PRM-040).
  - 6. A person who can write in both folders but manage neither still cannot move.
  - 7. The limits say that a move is an audience change and not a filing action, and the product treats it that way.
- **Data:** none new.
- **API and events:** none.
- **UI:** The absent action and the refusal.
- **Repo placement:** `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-980, PRM-040, PRM-030.
- **Acceptance:**
  - [ ] Manage is required.
  - [ ] Writers see no action.
  - [ ] The refusal test exists.
  - [ ] A request path exists.
  - [ ] The error names manage.
  - [ ] Two write grants are not enough.
  - [ ] The audience change limit is stated.
- **Test plan:** a writer test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-983 A move of a folder that holds items

- **Parent / sub-features:** parent PRM-980
- **What it does:** Moving a folder moves every item in it, and the confirmation states the item count and the people who lose access.
- **Rules and edge cases:**
  - 1. The confirmation names the item count and the number of people affected.
  - 2. The move is one action and one audit line, since a per item line would bury the record.
  - 3. A person who loses access to any item gets one notice per workspace and not one per item (PRM-864).
  - 4. A test asserts that a folder move produces one audit line.
  - 5. A folder that is itself a guest share cannot be moved into a folder the guests cannot read, per the guest rule (PRM-802).
  - 6. The undo of a folder move restores the folder and its items together (PRM-981).
  - 7. The limits say that a large folder move touches many people at once, and the notice batching is what keeps it readable.
- **Data:** none new.
- **API and events:** the folder moved event.
- **UI:** The confirmation.
- **Repo placement:** `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-980, PRM-802, PRM-864.
- **Acceptance:**
  - [ ] The count and people are named.
  - [ ] One audit line.
  - [ ] Notices are batched per workspace.
  - [ ] The audit test exists.
  - [ ] Guest shares are checked.
  - [ ] The undo covers the folder.
  - [ ] The batching limit is stated.
- **Test plan:** a folder move test, an audit test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is Arabic.

### PRM-984 A move across workspaces

- **Parent / sub-features:** parent PRM-980
- **What it does:** An item cannot move between workspaces, since the grants, roles, and guests do not carry.
- **Rules and edge cases:**
  - 1. The move action offers only folders in the item's own workspace.
  - 2. A direct call naming another workspace is refused with a stated line.
  - 3. A test asserts that a cross workspace move is refused.
  - 4. The alternative is a copy into the other workspace, which creates a new item with its own id and history (PRM-530).
  - 5. The refusal names the copy path, so a person has a next step.
  - 6. A workspace that shares a parent organization is still a different workspace for this rule.
  - 7. The limits say that a move across workspaces would carry grants that mean nothing there, and the product refuses instead.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-980, PRM-530, PRM-040.
- **Acceptance:**
  - [ ] Only own workspace folders are offered.
  - [ ] A direct call is refused.
  - [ ] The refusal test exists.
  - [ ] The copy path is named.
  - [ ] The refusal is actionable.
  - [ ] An organization does not change it.
  - [ ] The meaningless grants limit is stated.
- **Test plan:** a refusal test, a copy path test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-985 The record of a move

- **Parent / sub-features:** parent PRM-980
- **What it does:** The record keeps the old folder, the new folder, the mover, and the time, and it is readable by the item's admins.
- **Rules and edge cases:**
  - 1. The record has the old folder id, the new folder id, the mover, and the time.
  - 2. The item's activity shows one line naming both folders, visible to people who can read the item.
  - 3. The line is shown to a person who can read the item but not the old folder, and it names the old folder, since the line is about the item.
  - 4. A test asserts that the activity line names both folders.
  - 5. The record survives the deletion of either folder, with the folder's name as it was.
  - 6. The audit log gets one line, per the folder rule (PRM-983).
  - 7. The limits say that a name of a folder a person cannot read can appear in an item's history, and the product accepts that because the move is the item's own story.
- **Data:** the move record.
- **API and events:** none.
- **UI:** The activity line.
- **Repo placement:** `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-980, PRM-460, PRM-983.
- **Acceptance:**
  - [ ] Four fields are recorded.
  - [ ] One activity line appears.
  - [ ] The old folder is named to readers.
  - [ ] The line test exists.
  - [ ] Folder deletion does not remove it.
  - [ ] One audit line.
  - [ ] The folder name limit is stated.
- **Test plan:** a record test, an activity test, a deletion test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-986 A move into a folder the person cannot write

- **Parent / sub-features:** parent PRM-980
- **What it does:** The destination picker offers only folders the person can write, and it explains the absence rather than hiding it.
- **Rules and edge cases:**
  - 1. The picker lists folders with the write grant.
  - 2. When no folder qualifies, the picker says so and names what is needed.
  - 3. A test asserts that the picker hides a folder without the write grant.
  - 4. The picker shows the destination's audience count, so a person sees how many will gain access.
  - 5. The picker does not offer a folder that is archived (PRM-850).
  - 6. A recent destination appears first, since most moves repeat.
  - 7. The limits say that the picker is a convenience and the grant check at the move is the authority.
- **Data:** none new.
- **API and events:** none.
- **UI:** The picker.
- **Repo placement:** `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-980, PRM-850, PRM-030.
- **Acceptance:**
  - [ ] Only writable folders appear.
  - [ ] An empty picker explains itself.
  - [ ] The filter test exists.
  - [ ] Audience counts are shown.
  - [ ] Archived folders are excluded.
  - [ ] Recents come first.
  - [ ] The picker limit is stated.
- **Test plan:** a picker test, an empty state test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The picker is Arabic.

### PRM-987 A move that leaves the item in no folder

- **Parent / sub-features:** parent PRM-980
- **What it does:** An item always has a folder, and a move to the workspace's unfiled area is a stated destination and not an absence.
- **Rules and edge cases:**
  - 1. Every workspace has one unfiled area, and it is a folder with its own grants.
  - 2. An item created outside a folder goes to the unfiled area, so no item is folderless.
  - 3. A test asserts that every item has a folder id.
  - 4. A move to the unfiled area is a move like any other and applies that area's grants.
  - 5. The unfiled area's grants are managed by the workspace's admins.
  - 6. Deleting a folder moves its items to the unfiled area after a confirmation, and the count is named.
  - 7. The limits say that the unfiled area is often readable by the whole workspace, and the help says so before a person uses it as a destination.
- **Data:** the unfiled area id.
- **API and events:** none.
- **UI:** The unfiled area in the picker.
- **Repo placement:** `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-980, PRM-050, PRM-410.
- **Acceptance:**
  - [ ] One unfiled area exists.
  - [ ] No item is folderless.
  - [ ] The folder id test exists.
  - [ ] It is a normal destination.
  - [ ] Admins manage its grants.
  - [ ] A folder delete moves items there.
  - [ ] The wide access limit is stated.
- **Test plan:** a folder id test, a delete test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The area name is Arabic.

### PRM-988 A move of an item that someone is editing

- **Parent / sub-features:** parent PRM-980
- **What it does:** A move does not disturb an open editor, and the editor's next save applies to the item in its new folder.
- **Rules and edge cases:**
  - 1. The editor holds the item id and not its folder, so a move does not break the save.
  - 2. A person who loses access because of the move has their save refused with a stated line (PRM-020).
  - 3. A test asserts that a save after a move works for a person who kept access.
  - 4. The editor shows one line when the item moved, so the person is not surprised by a changed breadcrumb.
  - 5. The move does not lock the item, since a move is not an edit of its content.
  - 6. A person who gains access by the move can open the item on their next refresh.
  - 7. The limits say that a move can remove access under someone who is typing, and the save refusal is how they find out.
- **Data:** none new.
- **API and events:** none.
- **UI:** The editor's line.
- **Repo placement:** `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-980, PRM-020, PRM-530.
- **Acceptance:**
  - [ ] The editor holds the item id.
  - [ ] A lost access save is refused.
  - [ ] The save test exists.
  - [ ] One line appears in the editor.
  - [ ] No lock is taken.
  - [ ] A gained access opens on refresh.
  - [ ] The typing limit is stated.
- **Test plan:** a save test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-989 What a move cannot promise

- **Parent / sub-features:** parent PRM-980
- **What it does:** The limits are stated, because a move feels like filing.
- **Rules and edge cases:**
  - 1. It cannot keep a colleague's access, since access follows the folder.
  - 2. It cannot carry grants across workspaces, and a copy is the alternative.
  - 3. It cannot undo an edit or a comment made after the move.
  - 4. It cannot hide the old folder's name from the item's own history.
  - 5. It cannot protect someone who is editing when their access goes away, beyond a clear refusal.
  - 6. It cannot make an item folderless, and the unfiled area is a real destination with real grants.
  - 7. Nothing here weakens a permission check, and a conflict between a quick move and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the move help.
- **Repo placement:** `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-980, PRM-984, PRM-988.
- **Acceptance:**
  - [ ] The access limit is stated.
  - [ ] The cross workspace limit is stated.
  - [ ] The undo limit is stated.
  - [ ] The history limit is stated.
  - [ ] The editor limit is stated.
  - [ ] The unfiled area limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
