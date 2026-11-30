# 11.103 A person who wants to see what they can reach

A person asks what they have access to. These entries say what an access overview shows.

### PRM-1070 The overview lists workspaces and roles first

- **Parent / sub-features:** children PRM-1071 (overview), PRM-1076 (record), PRM-1079 (limits)
- **What it does:** The overview lists each workspace with the person's role, their guest rows, and the count of items they can reach.
- **Rules and edge cases:**
  - 1. Each workspace row shows the name, the role, and a count of items the person can read.
  - 2. A workspace where the person is a guest shows the guest marker and the item count (PRM-812).
  - 3. A test asserts that the count matches the items the person can open.
  - 4. The count is computed from grants and not from opens, so an unopened item counts.
  - 5. A workspace where the person is suspended shows as suspended and its count is hidden (PRM-997).
  - 6. The overview is the person's own and is readable with no extra grant.
  - 7. The limits say that a count is a number and not a list, and the item list is the next step.
- **Data:** none new.
- **API and events:** none.
- **UI:** The overview.
- **Repo placement:** `packages/core/src/permissions/overview.ts` (new).
- **Dependencies:** PRM-010, PRM-812, PRM-997.
- **Acceptance:**
  - [ ] Three facts appear per row.
  - [ ] Guests are marked.
  - [ ] The count test exists.
  - [ ] The count uses grants.
  - [ ] Suspended workspaces hide their count.
  - [ ] The overview needs no grant.
  - [ ] The count limit is stated.
- **Test plan:** an overview test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no overview.
- **Arabic and RTL:** The overview is Arabic.

### PRM-1071 The overview's item list

- **Parent / sub-features:** parent PRM-1070
- **What it does:** A workspace row expands into the items the person can read, sorted by folder, with a filter for items they can manage.
- **Rules and edge cases:**
  - 1. The list groups by folder and shows each item's name and its role on the item.
  - 2. The filter narrows to items where the person holds the manage grant, since those are the items they can change.
  - 3. A test asserts that the manage filter returns only manageable items.
  - 4. The list is capped at a stated number of rows and says when it is truncated, with a link to the workspace's own search.
  - 5. An item the person can reach only through a link is listed with a link marker.
  - 6. The list does not show items the person cannot read, which is the point of a personal overview.
  - 7. The limits say that the list is a view of grants and not of activity, and opens are a separate report (PRM-972).
- **Data:** none new.
- **API and events:** none.
- **UI:** The item list and the filter.
- **Repo placement:** `packages/core/src/permissions/overview.ts` (new).
- **Dependencies:** PRM-1070, PRM-030, PRM-972.
- **Acceptance:**
  - [ ] Items group by folder.
  - [ ] The manage filter works.
  - [ ] The filter test exists.
  - [ ] The cap is stated.
  - [ ] Links are marked.
  - [ ] Unreadable items are absent.
  - [ ] The grants not activity limit is stated.
- **Test plan:** a list test, a filter test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1072 An overview of what a person can manage

- **Parent / sub-features:** parent PRM-1070
- **What it does:** The overview names the powers a person holds in each workspace in plain words, so a role name is not the only answer.
- **Rules and edge cases:**
  - 1. Each workspace row lists the powers in plain words, taken from the same source as the check (PRM-020).
  - 2. The list names what the person cannot do in one line, so a gap is visible.
  - 3. A test asserts that the listed powers match the checks for a sample role.
  - 4. The owner's two exclusive powers are listed as the owner's (PRM-1005).
  - 5. An elevated power appears with its end time, per the elevation rule (PRM-1020).
  - 6. The list is one screen per workspace and does not repeat the roles screen's table.
  - 7. The limits say that plain words are a summary and the check is the authority, and a mismatch is a bug the test catches.
- **Data:** none new.
- **API and events:** none.
- **UI:** The powers list.
- **Repo placement:** `packages/core/src/permissions/overview.ts` (new).
- **Dependencies:** PRM-1070, PRM-020, PRM-1020.
- **Acceptance:**
  - [ ] Powers are in plain words.
  - [ ] The cannot line appears.
  - [ ] The match test exists.
  - [ ] Owner powers are named.
  - [ ] Elevations show an end time.
  - [ ] It is one screen per workspace.
  - [ ] The summary limit is stated.
- **Test plan:** a match test, a copy review, a render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1073 An overview that a person can export

- **Parent / sub-features:** parent PRM-1070
- **What it does:** A person can export their own overview as a table, for a handover or a review.
- **Rules and edge cases:**
  - 1. The export has one row per workspace and one row per item with its role.
  - 2. The export names only the person's own access and no one else's.
  - 3. A test asserts that the export has no other person's name.
  - 4. The export is capped at the same row count as the list, and the cap is shown before the export.
  - 5. The export records one audit line in the person's own activity, per the export rule (PRM-977).
  - 6. The file is plain text, so the person is told that it leaves the vault's protection where the rows name vault items.
  - 7. The limits say that an exported overview is a map of a person's access, and the person's own choice is the gate.
- **Data:** none new.
- **API and events:** the overview exported event.
- **UI:** The export action.
- **Repo placement:** `packages/core/src/permissions/overview.ts` (new).
- **Dependencies:** PRM-1070, PRM-977, PRM-460.
- **Acceptance:**
  - [ ] Rows follow the two shapes.
  - [ ] Only own access appears.
  - [ ] The own only test exists.
  - [ ] The cap is shown.
  - [ ] One audit line is written.
  - [ ] The plain text warning appears.
  - [ ] The map limit is stated.
- **Test plan:** an export test, an own only test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The action is Arabic.

### PRM-1074 An overview for a person with no access anywhere

- **Parent / sub-features:** parent PRM-1070
- **What it does:** A person whose access was removed sees an empty overview with one line saying how to ask for access.
- **Rules and edge cases:**
  - 1. The empty state names the workspace where they last had access, if any, and the person who removed it.
  - 2. The line offers the access request path, per the request rule (ENC-743).
  - 3. A test asserts that the empty state offers the request.
  - 4. The overview does not list workspaces the person was removed from as if they were theirs.
  - 5. A person with only guest rows sees those rows and the empty member state.
  - 6. The empty state is not an error and shows no error styling.
  - 7. The limits say that an empty overview is a real state and the product says so plainly.
- **Data:** none new.
- **API and events:** none.
- **UI:** The empty state.
- **Repo placement:** `packages/core/src/permissions/overview.ts` (new).
- **Dependencies:** PRM-1070, ENC-743, PRM-993.
- **Acceptance:**
  - [ ] The last workspace is named.
  - [ ] The request path is offered.
  - [ ] The empty state test exists.
  - [ ] Removed workspaces are not listed.
  - [ ] Guest rows appear.
  - [ ] No error styling.
  - [ ] The real state limit is stated.
- **Test plan:** an empty state test, a guest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1075 An overview that an admin reads for a person

- **Parent / sub-features:** parent PRM-1070; children PRM-410
- **What it does:** An admin with the member management grant can read a member's overview, and the person is told once that it happened.
- **Rules and edge cases:**
  - 1. The admin's view is the same overview for another person, and it needs the member management grant.
  - 2. The person gets one line naming the admin and the time, since an admin reading a person's access is a real read.
  - 3. A test asserts that the person is told once.
  - 4. The admin's read is recorded in the audit log before the view renders (PRM-480).
  - 5. The admin cannot export another person's overview, since an export leaves the product.
  - 6. A person can see who read their overview in their own activity, per the own activity rule (PRM-973).
  - 7. The limits say that an admin's read is visible, which is what makes it answerable.
- **Data:** none new.
- **API and events:** the overview read by admin event.
- **UI:** The admin view and the person's line.
- **Repo placement:** `packages/core/src/permissions/overview.ts` (new).
- **Dependencies:** PRM-1070, PRM-480, PRM-973.
- **Acceptance:**
  - [ ] The grant is required.
  - [ ] One line goes to the person.
  - [ ] The line test exists.
  - [ ] The audit comes first.
  - [ ] No export of another person's view.
  - [ ] The person sees the read.
  - [ ] The visible limit is stated.
- **Test plan:** an admin read test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1076 The record of an overview read

- **Parent / sub-features:** parent PRM-1070
- **What it does:** The record keeps each admin read of an overview with the admin, the person, and the time, and both of them can read it.
- **Rules and edge cases:**
  - 1. The record has the admin, the person, and the time, and no item names.
  - 2. The person and the admin read the record, and the workspace's other admins read it too.
  - 3. A test asserts that the record holds no item names.
  - 4. The record is kept for one year, which is our number.
  - 5. The audit log gets one line per read, per the read rule (PRM-1075).
  - 6. The record is removed with the workspace.
  - 7. The limits say that the record answers what an admin looked at and not why, and the admin's own note is the why.
- **Data:** the read record.
- **API and events:** none.
- **UI:** The record view.
- **Repo placement:** `packages/core/src/permissions/overview.ts` (new).
- **Dependencies:** PRM-1070, PRM-1075, PRM-460.
- **Acceptance:**
  - [ ] Three fields are recorded.
  - [ ] Three audiences can read it.
  - [ ] The no names test exists.
  - [ ] One year is stated.
  - [ ] Audit lines follow.
  - [ ] Removal follows the workspace.
  - [ ] The why limit is stated.
- **Test plan:** a record test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The view is Arabic.

### PRM-1077 An overview that disagrees with an item

- **Parent / sub-features:** parent PRM-1070
- **What it does:** When the overview and an item disagree about access, the item's own check wins and the disagreement is reported as a defect.
- **Rules and edge cases:**
  - 1. The item view runs its own check and does not trust the overview (PRM-020).
  - 2. A disagreement shows the person one line saying the item's access is being checked, and it is recorded as a defect with no content.
  - 3. A test asserts that the item's check decides.
  - 4. The overview's count is recomputed on the next load, so a stale count corrects itself.
  - 5. The defect record holds the item id and the person id and no item content.
  - 6. The product does not offer a refresh button, since a refresh on a permission is a false comfort.
  - 7. The limits say that a disagreement is a bug and not a security hole, and the item's check is why.
- **Data:** the defect record.
- **API and events:** none.
- **UI:** The line.
- **Repo placement:** `packages/core/src/permissions/overview.ts` (new).
- **Dependencies:** PRM-1070, PRM-020, PRM-040.
- **Acceptance:**
  - [ ] The item's check decides.
  - [ ] The line appears.
  - [ ] The check test exists.
  - [ ] The count recomputes.
  - [ ] No content is recorded.
  - [ ] No refresh button exists.
  - [ ] The bug limit is stated.
- **Test plan:** a disagreement test, a defect test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1078 An overview in an archived workspace

- **Parent / sub-features:** parent PRM-1070; children PRM-850
- **What it does:** An archived workspace appears in the overview as read only with its role, and its item count still counts.
- **Rules and edge cases:**
  - 1. The row shows the archived state and the role.
  - 2. The item count includes the workspace's items, since they are still readable.
  - 3. A test asserts that an archived row shows the state.
  - 4. The powers list drops the write powers and keeps the read powers, per the archive rule (PRM-850).
  - 5. An export includes archived rows with the state in a column.
  - 6. An unarchive returns the powers on the next load.
  - 7. The limits say that an archived row is a read only view and the product says so rather than hiding the workspace.
- **Data:** none new.
- **API and events:** none.
- **UI:** The archived row.
- **Repo placement:** `packages/core/src/permissions/overview.ts` (new).
- **Dependencies:** PRM-1070, PRM-850, PRM-1072.
- **Acceptance:**
  - [ ] The state is shown.
  - [ ] The count includes items.
  - [ ] The state test exists.
  - [ ] Write powers drop.
  - [ ] The export has a state column.
  - [ ] Unarchive restores powers.
  - [ ] The read only limit is stated.
- **Test plan:** an archive test, a powers test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The row is Arabic.

### PRM-1079 What an access overview cannot promise

- **Parent / sub-features:** parent PRM-1070
- **What it does:** The limits are stated, because an overview feels like the whole answer.
- **Rules and edge cases:**
  - 1. It cannot list an item a person can reach only through a link they have not opened, beyond a marker.
  - 2. It cannot show who else can read an item, since that is the item's audience and not the person's view.
  - 3. It cannot be trusted over the item's own check, and a disagreement is a defect.
  - 4. It cannot show a count for a workspace where the person is suspended.
  - 5. It cannot be exported by an admin for another person.
  - 6. It cannot say what a person did, since opens are a separate report.
  - 7. Nothing here weakens a permission check, and a conflict between a complete overview and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the overview help.
- **Repo placement:** `packages/core/src/permissions/overview.ts` (new).
- **Dependencies:** PRM-1070, PRM-1077, PRM-1075.
- **Acceptance:**
  - [ ] The link limit is stated.
  - [ ] The audience limit is stated.
  - [ ] The check limit is stated.
  - [ ] The suspended limit is stated.
  - [ ] The export limit is stated.
  - [ ] The activity limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
