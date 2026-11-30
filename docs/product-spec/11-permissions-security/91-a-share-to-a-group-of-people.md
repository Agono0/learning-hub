# 11.91 A share to a group of people

A person shares an item with several people at once. These entries say what the audience becomes and how it changes later.

### PRM-950 A group share becomes individual grants

- **Parent / sub-features:** children PRM-951 (audience), PRM-956 (record), PRM-959 (limits)
- **What it does:** Choosing several people creates one grant per person, and the audience is a view over those grants and not an object that people join.
- **Rules and edge cases:**
  - 1. Each person gets their own grant with their own role, so removing one leaves the others untouched.
  - 2. The item shows the audience as a list of people, and the list is derived from the grants.
  - 3. A person added later is added by name and does not inherit from the group's membership.
  - 4. A test asserts that removing one person from a group share leaves the other grants in place.
  - 5. The grants share a batch id, so the activity can show one line for the share that created them.
  - 6. A group share of more than twenty people shows a warning that each person can read the item, which is the point of the warning.
  - 7. The limits say that a group share is not a living group, and a change to a person's membership elsewhere does not reach the item.
- **Data:** the batch id on each grant.
- **API and events:** the shared with several event.
- **UI:** The audience list.
- **Repo placement:** `packages/core/src/permissions/share.ts` (new).
- **Dependencies:** PRM-010, PRM-040, PRM-951.
- **Acceptance:**
  - [ ] One grant per person.
  - [ ] The audience is derived.
  - [ ] A later addition is by name.
  - [ ] The removal test exists.
  - [ ] The batch id is recorded.
  - [ ] A large share shows a warning.
  - [ ] The not a group limit is stated.
- **Test plan:** a grant test, a removal test, a batch test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no share batch model.
- **Arabic and RTL:** The audience list is Arabic.

### PRM-951 Picking the audience

- **Parent / sub-features:** parent PRM-950
- **What it does:** The picker offers people who can already read the item, then the workspace, then a name search, and it never offers a person outside the workspace.
- **Rules and edge cases:**
  - 1. The first section lists people already on the item, so a role change is one tap.
  - 2. The second lists the workspace's members, filtered to those without access.
  - 3. The third is a name search over members and accepted guests.
  - 4. A test asserts that the picker offers no one outside the workspace and its guests.
  - 5. A person without permission to share does not see the picker, per the share grant rule (PRM-030).
  - 6. The picker shows each person's current role on the item, or none.
  - 7. The limits say that the picker is a convenience and the grant check is the authority, and a stale picker cannot grant.
- **Data:** none new.
- **API and events:** none.
- **UI:** The picker.
- **Repo placement:** `packages/core/src/permissions/share.ts` (new).
- **Dependencies:** PRM-950, PRM-030, PRM-580.
- **Acceptance:**
  - [ ] Three sections appear.
  - [ ] The workspace filter works.
  - [ ] Search covers members and guests.
  - [ ] The scope test exists.
  - [ ] The picker needs the share grant.
  - [ ] Current roles are shown.
  - [ ] The picker limit is stated.
- **Test plan:** a picker test, a scope test, a grant test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The picker is Arabic.

### PRM-952 A group share of a folder

- **Parent / sub-features:** parent PRM-950
- **What it does:** A group share of a folder grants each person on the folder, and items added later are readable by the same people.
- **Rules and edge cases:**
  - 1. The grants are made on the folder, and an item's check includes its folder's grants (PRM-050).
  - 2. An item added later is readable without a new grant, which is what a folder share means.
  - 3. Removing one person from the folder removes their access to every item in it.
  - 4. A test asserts that an item added after a folder share is readable by the audience.
  - 5. The folder's audience list is the same derived list, so the two views agree.
  - 6. A single item can be restricted more tightly than its folder only through a deny, and the product does not offer one (PRM-060).
  - 7. The limits say that a folder share is broad by design, and the help says to share a folder only when every item in it is meant for the audience.
- **Data:** none new.
- **API and events:** none.
- **UI:** The folder audience list.
- **Repo placement:** `packages/core/src/permissions/share.ts` (new).
- **Dependencies:** PRM-950, PRM-050, PRM-060.
- **Acceptance:**
  - [ ] Grants are made on the folder.
  - [ ] Later items inherit.
  - [ ] Removal reaches every item.
  - [ ] The inheritance test exists.
  - [ ] Both lists agree.
  - [ ] No deny is offered.
  - [ ] The broad by design limit is stated.
- **Test plan:** an inheritance test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-953 A group share where one person fails

- **Parent / sub-features:** parent PRM-950
- **What it does:** If one grant fails, the others still apply and the failure is reported by name.
- **Rules and edge cases:**
  - 1. The grants are applied one by one, and a failure does not roll back the others.
  - 2. The result screen names the people who failed and the reason for each.
  - 3. A failed grant is not retried automatically, since a retry loop on a permission is a surprise.
  - 4. A test asserts that one failure leaves the other grants in place.
  - 5. The batch id records which grants succeeded, so the activity line can say how many.
  - 6. The sharer can retry the failed names from the result screen.
  - 7. The limits say that a partial share is possible, and the result screen is how a person knows.
- **Data:** the per grant result.
- **API and events:** the share partially failed event.
- **UI:** The result screen.
- **Repo placement:** `packages/core/src/permissions/share.ts` (new).
- **Dependencies:** PRM-950, PRM-040, PRM-020.
- **Acceptance:**
  - [ ] Grants are applied one by one.
  - [ ] Failures are named.
  - [ ] No automatic retry.
  - [ ] The partial test exists.
  - [ ] The batch records successes.
  - [ ] A retry is offered.
  - [ ] The partial share limit is stated.
- **Test plan:** a partial test, a result test, a retry test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The result screen is Arabic.

### PRM-954 A group share that includes a guest

- **Parent / sub-features:** parent PRM-950; children PRM-800
- **What it does:** A guest can be in a group share, and the guest's grant is limited to the items shared and not the folder's future items.
- **Rules and edge cases:**
  - 1. A guest grant on a folder covers the folder's items at the time of the share only, which is our rule for guests (PRM-802).
  - 2. The result screen says so once, so the sharer is not surprised.
  - 3. A guest in a group share sees the other audience names, since they share the item (PRM-812).
  - 4. A test asserts that a guest does not see an item added after the folder share.
  - 5. The guest's grant carries the guest marker, so the audience list shows it.
  - 6. Removing the guest removes their access to every shared item in one action.
  - 7. The limits say that a guest's reach is a snapshot, and the help says to share items rather than folders with a guest.
- **Data:** the guest marker on the grant.
- **API and events:** none.
- **UI:** The guest marker in the list.
- **Repo placement:** `packages/core/src/permissions/share.ts` (new).
- **Dependencies:** PRM-950, PRM-802, PRM-812.
- **Acceptance:**
  - [ ] Guest folder grants are a snapshot.
  - [ ] The result screen says so.
  - [ ] Names are visible to the guest.
  - [ ] The snapshot test exists.
  - [ ] The marker appears.
  - [ ] Removal is one action.
  - [ ] The snapshot limit is stated.
- **Test plan:** a snapshot test, a marker test, a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is Arabic.

### PRM-955 A group share to a workspace group

- **Parent / sub-features:** parent PRM-950
- **What it does:** The picker can offer a group from the workspace's own groups, and choosing it grants each member by name at that moment.
- **Rules and edge cases:**
  - 1. The group is expanded at the time of the share, and the result screen shows the count.
  - 2. A person who joins the group later gets nothing, and the audience list does not grow.
  - 3. A person who leaves the group keeps the grant, since the grant was theirs.
  - 4. A test asserts that a later group member gets no access.
  - 5. The activity line names the group and the count, so the reason for the grants is readable.
  - 6. A group larger than fifty is refused with a stated line suggesting a folder share instead.
  - 7. The limits say that a group share is a snapshot of the group, and the product does not offer a live group grant.
- **Data:** the group id on the batch.
- **API and events:** none.
- **UI:** The group section of the picker.
- **Repo placement:** `packages/core/src/permissions/share.ts` (new).
- **Dependencies:** PRM-950, PRM-580, PRM-952.
- **Acceptance:**
  - [ ] The group is expanded at share time.
  - [ ] Later members get nothing.
  - [ ] Leavers keep the grant.
  - [ ] The snapshot test exists.
  - [ ] The line names the group and count.
  - [ ] Above fifty is refused.
  - [ ] The live group limit is stated.
- **Test plan:** an expansion test, a leaver test, a size test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-956 The record of a group share

- **Parent / sub-features:** parent PRM-950
- **What it does:** The record keeps the batch, the audience at the time, and the role given to each, and it survives later changes.
- **Rules and edge cases:**
  - 1. The record has the batch id, the sharer, the time, and the list of people with their roles.
  - 2. A person removed later stays in the record with the time of removal.
  - 3. The record is readable by the item's admins and by the sharer.
  - 4. A test asserts that a removed person remains in the record.
  - 5. The audit log gets one line for the batch and one for each later removal (PRM-460).
  - 6. The record is removed with the item.
  - 7. The limits say that the record tells who could read an item at a time, which is what a review needs, and it cannot say who opened it (PRM-470).
- **Data:** the batch record.
- **API and events:** none.
- **UI:** The admin record view.
- **Repo placement:** `packages/core/src/permissions/share.ts` (new).
- **Dependencies:** PRM-950, PRM-460, PRM-470.
- **Acceptance:**
  - [ ] Four fields are recorded.
  - [ ] Removals are dated in the record.
  - [ ] Two audiences can read it.
  - [ ] The removal record test exists.
  - [ ] Audit lines follow the rule.
  - [ ] Removal follows the item.
  - [ ] The opened limit is stated.
- **Test plan:** a record test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The record view is Arabic.

### PRM-957 A group share that a person did not want

- **Parent / sub-features:** parent PRM-950
- **What it does:** A person who receives a share they did not want can hide it from their list without removing their access.
- **Rules and edge cases:**
  - 1. Hiding an item removes it from the person's list and leaves the grant in place.
  - 2. The person can unhide it from a hidden list in their settings.
  - 3. Hiding does not tell the sharer, since it is the person's own view.
  - 4. A test asserts that a hidden item is still readable by its id.
  - 5. A hidden item's notice still arrives, so hiding is not a mute for notices (PRM-937).
  - 6. A person cannot hide an item they own.
  - 7. The limits say that hiding is a view setting and not a refusal, and a sharer who needs to know should ask.
- **Data:** the hidden flag per person and item.
- **API and events:** none.
- **UI:** The hide action and the hidden list.
- **Repo placement:** `packages/core/src/permissions/share.ts` (new).
- **Dependencies:** PRM-950, PRM-937, PRM-520.
- **Acceptance:**
  - [ ] Hiding keeps the grant.
  - [ ] Unhide works from settings.
  - [ ] The sharer is not told.
  - [ ] The still readable test exists.
  - [ ] Notices still arrive.
  - [ ] Owners cannot hide.
  - [ ] The view setting limit is stated.
- **Test plan:** a hide test, an unhide test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The action is Arabic.

### PRM-958 A group share into a workspace that is near its member limit

- **Parent / sub-features:** parent PRM-950; children PRM-580
- **What it does:** A group share cannot add guests past the workspace's guest limit, and the picker says which people were left out.
- **Rules and edge cases:**
  - 1. The guest limit is checked before the grants are applied, so a share does not half add guests.
  - 2. The picker marks the guests beyond the limit and does not select them.
  - 3. The result screen names the people left out and the reason.
  - 4. A test asserts that a share over the guest limit adds no guest.
  - 5. Members are not subject to the guest limit, and the member limit is a separate check (PRM-581).
  - 6. The sharer can ask an admin to raise the limit, and the message names the limit.
  - 7. The limits say that a limit can stop a share, and the product tells the sharer before the grants rather than after.
- **Data:** none new.
- **API and events:** none.
- **UI:** The marked guests and the result line.
- **Repo placement:** `packages/core/src/permissions/share.ts` (new).
- **Dependencies:** PRM-950, PRM-580, PRM-581.
- **Acceptance:**
  - [ ] The limit is checked first.
  - [ ] The picker marks excess guests.
  - [ ] The result names them.
  - [ ] The no guest test exists.
  - [ ] Members are checked separately.
  - [ ] An admin request is offered.
  - [ ] The limit stop is stated.
- **Test plan:** a limit test, a marking test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The result line is Arabic.

### PRM-959 What a group share cannot promise

- **Parent / sub-features:** parent PRM-950
- **What it does:** The limits are stated, because sharing with a group feels like sharing with a group.
- **Rules and edge cases:**
  - 1. It cannot follow a group's membership after the share, and a later member gets nothing.
  - 2. It cannot be undone in one action after a person changes the item, and each grant is removed on its own.
  - 3. It cannot hide the audience from itself, since people who share an item can see each other.
  - 4. It cannot promise that every grant applied, and a partial share is possible with a result screen.
  - 5. It cannot keep a removed person from having read the item while they had access.
  - 6. It cannot hide an item from a person's own list on their behalf, since hiding is theirs.
  - 7. Nothing here weakens a permission check, and a conflict between a broad share and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the share help.
- **Repo placement:** `packages/core/src/permissions/share.ts` (new).
- **Dependencies:** PRM-950, PRM-955, PRM-953.
- **Acceptance:**
  - [ ] The membership limit is stated.
  - [ ] The undo limit is stated.
  - [ ] The audience visibility limit is stated.
  - [ ] The partial share limit is stated.
  - [ ] The past reading limit is stated.
  - [ ] The hiding limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
