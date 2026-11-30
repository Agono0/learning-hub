# 11.95 A person who works in two workspaces

One account can belong to several workspaces. These entries say what stays separate and what crosses.

### PRM-990 Membership in one workspace grants nothing in another

- **Parent / sub-features:** children PRM-991 (separation), PRM-996 (switching), PRM-999 (limits)
- **What it does:** Each workspace's grants are separate, and a person's role in one workspace means nothing in the other.
- **Rules and edge cases:**
  - 1. Every grant names a workspace, and a check reads only grants for the item's workspace (PRM-020).
  - 2. An owner in one workspace has no access in another until they are invited.
  - 3. A test asserts that an owner of one workspace cannot read an item in another.
  - 4. A person's name and address are the same across workspaces, since they are account facts.
  - 5. A person's guest rows in one workspace do not affect their membership in another.
  - 6. The product shows the workspace name on every item view, so a person knows which grants apply.
  - 7. The limits say that one account is one identity, and two workspaces see the same name.
- **Data:** the workspace id on every grant.
- **API and events:** none.
- **UI:** The workspace name on item views.
- **Repo placement:** `packages/core/src/permissions/workspaces.ts` (new).
- **Dependencies:** PRM-010, PRM-020, PRM-991.
- **Acceptance:**
  - [ ] Grants name a workspace.
  - [ ] A check reads one workspace.
  - [ ] The separation test exists.
  - [ ] Names and addresses are shared.
  - [ ] Guest rows stay local.
  - [ ] The workspace name is shown.
  - [ ] The one identity limit is stated.
- **Test plan:** a separation test, a guest test, a render test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no workspace separation rule.
- **Arabic and RTL:** The workspace name is Arabic.

### PRM-991 A search that stays inside one workspace

- **Parent / sub-features:** parent PRM-990
- **What it does:** Search runs inside the workspace a person is in, and a result never comes from another workspace.
- **Rules and edge cases:**
  - 1. The search query carries the workspace and the search index is filtered by it.
  - 2. A person can search across their workspaces only through a stated separate view that lists workspaces and not items.
  - 3. A test asserts that a search in one workspace returns nothing from another.
  - 4. The separate view names each workspace's result count and needs a second step to open one.
  - 5. A guest search is limited to the items shared with the guest, per the guest rule (PRM-801).
  - 6. The search index is per workspace, so a stale index cannot cross.
  - 7. The limits say that a person with two workspaces needs two searches, and the separate view is the shortcut.
- **Data:** none new.
- **API and events:** none.
- **UI:** The search box and the separate view.
- **Repo placement:** `packages/core/src/permissions/workspaces.ts` (new).
- **Dependencies:** PRM-990, PRM-801, PRM-020.
- **Acceptance:**
  - [ ] Search is workspace filtered.
  - [ ] The cross view lists workspaces only.
  - [ ] The filter test exists.
  - [ ] Counts appear in the cross view.
  - [ ] Guest search is limited.
  - [ ] The index is per workspace.
  - [ ] The two searches limit is stated.
- **Test plan:** a filter test, a guest test, a cross view test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The view is Arabic.

### PRM-992 A person invited to a second workspace

- **Parent / sub-features:** parent PRM-990
- **What it does:** An invitation names the workspace, and accepting adds membership there without changing anything in the first.
- **Rules and edge cases:**
  - 1. The invitation shows the workspace name, the inviter, and the role offered.
  - 2. Accepting adds a membership row for that workspace and touches no other workspace.
  - 3. A test asserts that accepting a second invitation leaves the first membership unchanged.
  - 4. The person's role in the second workspace is the offered role and not their role elsewhere.
  - 5. A person can decline, and the invitation expires after a stated period (PRM-560).
  - 6. The invitation is sent to the address the inviter typed, and a person who already has an account sees it in their list.
  - 7. The limits say that an inviter can learn that a person already uses the product, which the invitation flow reveals by joining the account.
- **Data:** the membership row per workspace.
- **API and events:** the membership added event.
- **UI:** The invitation.
- **Repo placement:** `packages/core/src/permissions/workspaces.ts` (new).
- **Dependencies:** PRM-990, PRM-560, PRM-410.
- **Acceptance:**
  - [ ] Three facts appear on the invitation.
  - [ ] Accepting adds one membership.
  - [ ] The unchanged test exists.
  - [ ] The offered role applies.
  - [ ] Declining and expiry work.
  - [ ] An existing account sees it.
  - [ ] The address reveal limit is stated.
- **Test plan:** an accept test, a role test, an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The invitation is Arabic.

### PRM-993 A person removed from one workspace

- **Parent / sub-features:** parent PRM-990
- **What it does:** Removing a person from one workspace leaves their membership elsewhere and their account untouched.
- **Rules and edge cases:**
  - 1. The removal deletes the membership row for that workspace and its grants there.
  - 2. Their memberships elsewhere and their own items are untouched.
  - 3. A test asserts that a removal in one workspace leaves the other membership in place.
  - 4. The person gets one line naming the workspace and no reason, since a reason is the admin's to share (PRM-790).
  - 5. A mention or an audit line in the other workspace is unaffected.
  - 6. The removed person's guest rows in the first workspace are removed with the membership (PRM-805).
  - 7. The limits say that a removal is per workspace and cannot be a global account action, since no one workspace owns the account.
- **Data:** none new.
- **API and events:** the membership removed event.
- **UI:** The line.
- **Repo placement:** `packages/core/src/permissions/workspaces.ts` (new).
- **Dependencies:** PRM-990, PRM-790, PRM-805.
- **Acceptance:**
  - [ ] One membership is removed.
  - [ ] Other workspaces are untouched.
  - [ ] The isolation test exists.
  - [ ] The line names the workspace.
  - [ ] Other records are unaffected.
  - [ ] Guest rows go with it.
  - [ ] The per workspace limit is stated.
- **Test plan:** a removal test, an isolation test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-994 A person who shares an item across workspaces

- **Parent / sub-features:** parent PRM-990
- **What it does:** An item cannot be shared into another workspace, and the copy path is the stated alternative (PRM-984).
- **Rules and edge cases:**
  - 1. The share picker offers only people in the item's workspace and its guests.
  - 2. A person who is in both workspaces can be granted on the item as a member of the item's workspace.
  - 3. A test asserts that a person's other workspace membership does not grant access.
  - 4. A copy into the other workspace is a new item with its own grants and history.
  - 5. The refusal names the copy path, so a person has a next step.
  - 6. A cross workspace link is not offered, since a link is a grant outside the workspace (ENC-560).
  - 7. The limits say that two workspaces are two audiences, and the product does not bridge them.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal and the copy action.
- **Repo placement:** `packages/core/src/permissions/workspaces.ts` (new).
- **Dependencies:** PRM-990, PRM-984, PRM-530.
- **Acceptance:**
  - [ ] The picker is workspace scoped.
  - [ ] Dual membership grants nothing extra.
  - [ ] The dual membership test exists.
  - [ ] The copy path is named.
  - [ ] The refusal is actionable.
  - [ ] No cross link.
  - [ ] The two audiences limit is stated.
- **Test plan:** a picker test, a dual membership test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-995 A person whose two workspaces have the same name

- **Parent / sub-features:** parent PRM-990
- **What it does:** Two workspaces can share a name, and the product shows a short distinguishing line wherever a name alone would be ambiguous.
- **Rules and edge cases:**
  - 1. The switcher shows the workspace name and, on a duplicate, the address of its owner or its creation date.
  - 2. The product does not require unique workspace names.
  - 3. A test asserts that a duplicate name shows the second line.
  - 4. An item view's workspace label uses the same second line when a duplicate exists.
  - 5. A notice names the workspace, and on a duplicate it adds the second line, so a person knows which one.
  - 6. The second line is chosen by the workspace's owner from two stated options.
  - 7. The limits say that a duplicate name is a real confusion risk, and the second line is the mitigation.
- **Data:** none new.
- **API and events:** none.
- **UI:** The second line.
- **Repo placement:** `packages/core/src/permissions/workspaces.ts` (new).
- **Dependencies:** PRM-990, PRM-996, PRM-520.
- **Acceptance:**
  - [ ] Duplicates are allowed.
  - [ ] The second line appears on a duplicate.
  - [ ] The duplicate test exists.
  - [ ] Item views use the line.
  - [ ] Notices use the line.
  - [ ] The owner picks the line.
  - [ ] The confusion limit is stated.
- **Test plan:** a duplicate test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The second line is Arabic.

### PRM-996 The workspace switcher

- **Parent / sub-features:** parent PRM-990
- **What it does:** The switcher lists each workspace with the person's role there, and switching does not sign the person out of anything.
- **Rules and edge cases:**
  - 1. Each row shows the workspace name, the person's role, and an unread count if any.
  - 2. Switching changes the workspace the views read and nothing else.
  - 3. A test asserts that a switch changes the role shown for the same person.
  - 4. The switcher is keyboard reachable and its rows are labeled for a screen reader.
  - 5. A guest workspace appears with the guest marker (PRM-812).
  - 6. The switcher remembers the last workspace per device, per the device rule (ENC-884).
  - 7. The limits say that the switcher is a view change and not a security boundary, and the check is what enforces separation.
- **Data:** the last workspace per device.
- **API and events:** none.
- **UI:** The switcher.
- **Repo placement:** `packages/core/src/permissions/workspaces.ts` (new).
- **Dependencies:** PRM-990, PRM-812, ENC-884.
- **Acceptance:**
  - [ ] Three facts appear per row.
  - [ ] Switching changes only the view.
  - [ ] The role test exists.
  - [ ] It is keyboard reachable.
  - [ ] Guests are marked.
  - [ ] The last workspace is remembered.
  - [ ] The not a boundary limit is stated.
- **Test plan:** a switcher test, a keyboard test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The switcher is Arabic.

### PRM-997 A person whose account is in a workspace they were suspended from

- **Parent / sub-features:** parent PRM-990; children PRM-795
- **What it does:** A suspension applies to one workspace, and the person's other workspaces keep working.
- **Rules and edge cases:**
  - 1. The suspension row names the workspace and leaves other memberships active.
  - 2. The switcher shows the suspended workspace as suspended and does not open it.
  - 3. A test asserts that a suspension in one workspace does not block another.
  - 4. A suspended person's grants in that workspace are inactive but kept, so an unsuspend restores them (PRM-796).
  - 5. The person sees one line naming the workspace, and the reason is the admin's to share (PRM-790).
  - 6. A suspended person's name still appears on items in that workspace, marked as suspended.
  - 7. The limits say that a suspension is per workspace, and the product has no global account suspension.
- **Data:** the suspension row.
- **API and events:** the person suspended event.
- **UI:** The switcher row.
- **Repo placement:** `packages/core/src/permissions/workspaces.ts` (new).
- **Dependencies:** PRM-990, PRM-795, PRM-796.
- **Acceptance:**
  - [ ] The suspension is per workspace.
  - [ ] The switcher shows it.
  - [ ] The isolation test exists.
  - [ ] Grants are kept inactive.
  - [ ] One line is shown.
  - [ ] The name is marked.
  - [ ] The no global suspension limit is stated.
- **Test plan:** an isolation test, a restore test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The row is Arabic.

### PRM-998 A person who wants one workspace's notices to stop

- **Parent / sub-features:** parent PRM-990
- **What it does:** A person can turn off notices for one workspace and keep them for another.
- **Rules and edge cases:**
  - 1. The setting is per person and per workspace, per the notice rule (PRM-937).
  - 2. Turning notices off does not change access or grants.
  - 3. A test asserts that a notice from a muted workspace is not sent.
  - 4. The setting does not mute a security notice, such as a key change or a device removal, per the security notice rule (PRM-470).
  - 5. The switcher shows a muted workspace with a marker, so a person remembers why it is quiet.
  - 6. Turning notices back on does not replay the missed ones.
  - 7. The limits say that a muted workspace can hide an access request for days, and the request list is the fallback.
- **Data:** the mute per person and workspace.
- **API and events:** none.
- **UI:** The setting and the marker.
- **Repo placement:** `packages/core/src/permissions/workspaces.ts` (new).
- **Dependencies:** PRM-990, PRM-937, PRM-470.
- **Acceptance:**
  - [ ] The mute is per workspace.
  - [ ] Access is unchanged.
  - [ ] The mute test exists.
  - [ ] Security notices still arrive.
  - [ ] A marker appears in the switcher.
  - [ ] No replay.
  - [ ] The request list fallback is stated.
- **Test plan:** a mute test, a security notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is Arabic.

### PRM-999 What two memberships cannot promise

- **Parent / sub-features:** parent PRM-990
- **What it does:** The limits are stated, because one login feels like one place.
- **Rules and edge cases:**
  - 1. It cannot grant access in one workspace from a role in another.
  - 2. It cannot search across workspaces in one query, and the cross view lists workspaces only.
  - 3. It cannot share an item across workspaces, and a copy is the alternative.
  - 4. It cannot keep a person's name different in two workspaces unless an admin sets a per workspace name (PRM-963).
  - 5. It cannot hide a person's membership in one workspace from another, since memberships are not disclosed across workspaces either way.
  - 6. It cannot make a suspension global or a removal global.
  - 7. Nothing here weakens a permission check, and a conflict between a convenient cross view and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the workspace help.
- **Repo placement:** `packages/core/src/permissions/workspaces.ts` (new).
- **Dependencies:** PRM-990, PRM-994, PRM-991.
- **Acceptance:**
  - [ ] The role limit is stated.
  - [ ] The search limit is stated.
  - [ ] The share limit is stated.
  - [ ] The name limit is stated.
  - [ ] The disclosure limit is stated.
  - [ ] The global action limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
