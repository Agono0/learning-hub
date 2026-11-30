# 11.76 A guest invited to one item

A guest is an account with the smallest possible reach. These entries say what a guest can see, how the guest list is kept clean, and where the model stops.

### PRM-800 A guest is an account scoped to items

- **Parent / sub-features:** children PRM-801 (scope), PRM-806 (expiry), PRM-809 (limits)
- **What it does:** A guest is a member row with the guest kind, and every request it makes is checked against its item shares rather than a workspace role.
- **Rules and edge cases:**
  - 1. The guest row carries the kind, the inviter, the invite time, and an expiry.
  - 2. A guest has no role, and any request that needs a role is denied with the confirming denial rule (PRM-616).
  - 3. A guest can read and comment on the items shared with them and cannot create items, folders, or groups.
  - 4. A test asserts that a guest cannot create an item even inside a folder shared with them.
  - 5. A guest appears in the member list under a guests heading, with a count.
  - 6. A guest is not counted as a seat and the members page says so.
  - 7. The limits say that a guest with a share on a folder can read everything in it, and the inviter should share items instead.
- **Data:** the guest member row.
- **API and events:** the guest invited event.
- **UI:** The guests heading in the member list.
- **Repo placement:** `packages/core/src/permissions/guest.ts` (new).
- **Dependencies:** PRM-010, PRM-616, PRM-801.
- **Acceptance:**
  - [ ] The row has kind, inviter, time and expiry.
  - [ ] A guest has no role.
  - [ ] Reading and commenting only.
  - [ ] The create refusal test exists.
  - [ ] Guests are grouped with a count.
  - [ ] No seat is used.
  - [ ] The folder share limit is stated.
- **Test plan:** a scope test, a create test, a member list test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no guest kind.
- **Arabic and RTL:** The guests heading is Arabic.

### PRM-801 What a guest can reach

- **Parent / sub-features:** parent PRM-800
- **What it does:** A guest reaches the items they were shared and nothing adjacent, so a sibling item in the same folder stays closed.
- **Rules and edge cases:**
  - 1. An item share opens that item and not its folder, so the guest cannot list siblings.
  - 2. A folder share opens the folder and its items, and the invite screen says so before the share is created.
  - 3. A guest cannot open a parent folder from an item, since the breadcrumb shows the folder name without a link.
  - 4. A test asserts that a guest with an item share cannot list the folder.
  - 5. A guest can see the names of people who commented on a shared item, and not the wider member list.
  - 6. A guest cannot open a workspace search, and search inside a shared item covers that item only.
  - 7. The limits say that a comment can carry information about other items, and the product cannot filter what people write.
- **Data:** none new.
- **API and events:** none.
- **UI:** The breadcrumb without a link.
- **Repo placement:** `packages/core/src/permissions/guest.ts` (new).
- **Dependencies:** PRM-800, PRM-040, PRM-010.
- **Acceptance:**
  - [ ] An item share does not open the folder.
  - [ ] A folder share says so before creation.
  - [ ] The breadcrumb is not a link.
  - [ ] The no list test exists.
  - [ ] Commenters are visible, the member list is not.
  - [ ] Search is item scoped.
  - [ ] The comment limit is stated.
- **Test plan:** a scope test, a breadcrumb test, a search test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The breadcrumb is Arabic and item names keep their direction.

### PRM-802 A guest who is invited twice

- **Parent / sub-features:** parent PRM-800
- **What it does:** A second invite to the same address reuses the guest account and adds the share, rather than creating a second identity.
- **Rules and edge cases:**
  - 1. The invite checks for an existing guest with the same address in the workspace and adds to that account.
  - 2. The second invite does not reset the expiry, and the invite screen shows the existing expiry.
  - 3. The guest gets one notice for the new share and no second account is created.
  - 4. A test asserts that two invites to one address produce one guest row and two shares.
  - 5. An address that belongs to a full member is not made a guest, and the invite offers to share with the member instead.
  - 6. A guest invited after their expiry is a fresh invite with a new expiry.
  - 7. The limits say that an address can be reused by a different person later, and the product cannot tell.
- **Data:** the share count on the guest.
- **API and events:** none.
- **UI:** The existing expiry on the invite screen.
- **Repo placement:** `packages/core/src/permissions/guest.ts` (new).
- **Dependencies:** PRM-800, PRM-040, PRM-742.
- **Acceptance:**
  - [ ] A second invite reuses the account.
  - [ ] The expiry is not reset.
  - [ ] One notice, one account.
  - [ ] The reuse test exists.
  - [ ] A member address is not made a guest.
  - [ ] A post expiry invite is fresh.
  - [ ] The address reuse limit is stated.
- **Test plan:** a reuse test, an expiry test, a member address test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The invite screen is Arabic.

### PRM-803 A guest and the workspace directory

- **Parent / sub-features:** parent PRM-800
- **What it does:** A guest does not appear in the workspace directory and cannot be mentioned by someone who does not share an item with them.
- **Rules and edge cases:**
  - 1. The mention picker for a member shows guests only for items they share, and it labels them as guests.
  - 2. A guest's profile is visible to people who share an item with them, and it shows the name and nothing else.
  - 3. A guest cannot be assigned work, added to a group, or made a reviewer.
  - 4. A test asserts that a guest does not appear in the directory list.
  - 5. The guest's email address is hidden from other guests, so two guests on one item do not learn each other's addresses.
  - 6. A member can see a guest's address, since the member may need to contact them.
  - 7. The limits say that two guests on one item can still see each other's names in a comment thread.
- **Data:** none new.
- **API and events:** none.
- **UI:** The labelled mention picker.
- **Repo placement:** `packages/core/src/permissions/guest.ts` (new).
- **Dependencies:** PRM-800, PRM-040, PRM-520.
- **Acceptance:**
  - [ ] Guests are pickable only on shared items.
  - [ ] A guest profile shows a name only.
  - [ ] Assignment and groups are refused.
  - [ ] The directory test exists.
  - [ ] Guest addresses are hidden from guests.
  - [ ] Members see the address.
  - [ ] The name visibility limit is stated.
- **Test plan:** a directory test, a profile test, an address test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The guest label is Arabic.

### PRM-804 A guest who asks for more

- **Parent / sub-features:** parent PRM-800
- **What it does:** A guest who needs to create or share is offered a full membership rather than an exception, so the model stays two kinds.
- **Rules and edge cases:**
  - 1. A denied request from a guest includes one line offering to ask the inviter for full membership.
  - 2. The offer sends one line to the inviter and not to the workspace admins.
  - 3. The inviter can convert the guest to a member, which keeps their shares and gives them a role.
  - 4. A test asserts that a guest's create attempt produces one offer and one line.
  - 5. The conversion is recorded with the actor and the time, and the guest gets one notice.
  - 6. The product does not offer a per permission exception for a guest, since that would be a role by another name.
  - 7. The limits say that a guest who needs to create often should be a member, and the product says so once and does not repeat it.
- **Data:** the conversion record.
- **API and events:** the guest converted event.
- **UI:** The offer line.
- **Repo placement:** `packages/core/src/permissions/guest.ts` (new).
- **Dependencies:** PRM-800, PRM-020, PRM-616.
- **Acceptance:**
  - [ ] The offer appears on a denial.
  - [ ] One line goes to the inviter.
  - [ ] Conversion keeps shares and adds a role.
  - [ ] The one line test exists.
  - [ ] The conversion is recorded.
  - [ ] No per permission exception exists.
  - [ ] The repeat limit is stated.
- **Test plan:** an offer test, a conversion test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The offer line is Arabic.

### PRM-805 A guest's activity inside a shared item

- **Parent / sub-features:** parent PRM-800
- **What it does:** A guest's comments and edits are recorded like anyone's, and an edit is allowed only where the share grants it.
- **Rules and edge cases:**
  - 1. The share can grant comment only or comment and edit, and the guest row shows which.
  - 2. An edit by a guest is recorded with the guest kind, so a reader knows the author was outside the workspace.
  - 3. A guest cannot resolve a comment thread, since resolving is a decision about the item's discussion.
  - 4. A test asserts that a comment only guest cannot edit the item body.
  - 5. The item's history shows the guest's name and the guest label on each change.
  - 6. A guest cannot delete their own comment after the item is locked (PRM-520), per the same rule as a member.
  - 7. The limits say that an edit by a guest is a change the workspace must review, and the product does not review it.
- **Data:** the grant on the share.
- **API and events:** none.
- **UI:** The guest label in the history.
- **Repo placement:** `packages/core/src/permissions/guest.ts` (new).
- **Dependencies:** PRM-800, PRM-520, PRM-380.
- **Acceptance:**
  - [ ] The share grants comment or comment and edit.
  - [ ] Edits carry the guest kind.
  - [ ] Resolving is refused.
  - [ ] The comment only test exists.
  - [ ] History labels guests.
  - [ ] Locked items follow PRM-520.
  - [ ] The review limit is stated.
- **Test plan:** an edit test, a resolve test, a history test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The guest label is Arabic.

### PRM-806 A guest invite that expires

- **Parent / sub-features:** parent PRM-800
- **What it does:** A guest account expires on a date the inviter sets, and expiry ends access without deleting the guest's comments.
- **Rules and edge cases:**
  - 1. The expiry is required and is at most 180 days, and the invite form refuses a longer one.
  - 2. On expiry the guest's sessions end and their shares are revoked, and the guest row is marked expired.
  - 3. Their comments stay, attributed, since a comment is part of the item's history.
  - 4. A test asserts that an expired guest cannot open a shared item.
  - 5. The inviter gets one notice 7 days before expiry and can extend it once by up to 180 days.
  - 6. An expired guest can be invited again, which is a new guest row with a new expiry.
  - 7. The limits say that an expiry does not remove what the guest copied while they had access.
- **Data:** the expiry and the extension count.
- **API and events:** the guest expired event.
- **UI:** The expiry field and the notice.
- **Repo placement:** `packages/core/src/permissions/guest.ts` (new).
- **Dependencies:** PRM-800, PRM-781, PRM-520.
- **Acceptance:**
  - [ ] The expiry is required and capped at 180 days.
  - [ ] Expiry ends sessions and revokes shares.
  - [ ] Comments stay attributed.
  - [ ] The expired access test exists.
  - [ ] One notice 7 days before.
  - [ ] One extension is allowed.
  - [ ] The copy limit is stated.
- **Test plan:** an expiry test, a notice test, an extension test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic and the date uses Arabic digits.

### PRM-807 The list of guests

- **Parent / sub-features:** parent PRM-800
- **What it does:** An admin sees every guest with what they can reach and when they expire, so a stale guest is easy to find.
- **Rules and edge cases:**
  - 1. The list shows the guest, the inviter, the item count, and the expiry, sorted by expiry.
  - 2. A filter shows guests who have not opened anything in 30 days.
  - 3. The list offers a bulk removal of selected guests, with a count and a confirmation.
  - 4. A test asserts that the bulk removal revokes every share of each removed guest.
  - 5. The list is visible to workspace admins and to the inviter for their own guests.
  - 6. The list caps at 200 rows with a total count and a filter to narrow.
  - 7. The limits say that an inactive guest may still be needed, and the product does not remove one on its own.
- **Data:** none new.
- **API and events:** the guests removed event.
- **UI:** The list with filters.
- **Repo placement:** `packages/core/src/permissions/guest.ts` (new).
- **Dependencies:** PRM-800, PRM-806, PRM-040.
- **Acceptance:**
  - [ ] Four fields are shown, sorted by expiry.
  - [ ] The 30 day inactivity filter exists.
  - [ ] Bulk removal has a count and confirmation.
  - [ ] The revoke test exists.
  - [ ] Admins and inviters see their scope.
  - [ ] The list caps at 200.
  - [ ] The inactivity limit is stated.
- **Test plan:** a list test, a filter test, a bulk removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-808 A guest who is the reason for a leak

- **Parent / sub-features:** parent PRM-800
- **What it does:** When a workspace suspects a guest of copying something, the product shows what they opened and nothing more, and says what it cannot show.
- **Rules and edge cases:**
  - 1. An admin can see the guest's open history for shared items, as first open times per item.
  - 2. The history does not include downloads, since the product records opens and not file saves.
  - 3. A guest's access can be ended at once with a removal, which is the only lever.
  - 4. A test asserts that the open history lists items and first open times only.
  - 5. The history is visible to admins and is recorded as being viewed, since viewing a person's history is itself a sensitive act.
  - 6. The removal is immediate and the guest's comments stay.
  - 7. The limits say that the product cannot show a screenshot or a copy, and the history is not evidence of what was taken.
- **Data:** the history view record.
- **API and events:** the history viewed event.
- **UI:** The open history list.
- **Repo placement:** `packages/core/src/permissions/guest.ts` (new).
- **Dependencies:** PRM-800, PRM-741, PRM-040.
- **Acceptance:**
  - [ ] First open times per item are shown.
  - [ ] Downloads are not shown.
  - [ ] Removal is immediate.
  - [ ] The list content test exists.
  - [ ] Viewing is recorded.
  - [ ] Comments stay after removal.
  - [ ] The evidence limit is stated.
- **Test plan:** a history test, a view record test, a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic and item names keep their direction.

### PRM-809 What a guest account cannot promise

- **Parent / sub-features:** parent PRM-800
- **What it does:** The limits are stated, because a guest account feels like a sealed container.
- **Rules and edge cases:**
  - 1. It cannot keep a guest from copying what they can read, and the product has no download record.
  - 2. It cannot verify that the person behind an address is the person invited.
  - 3. It cannot stop a guest from describing other items they saw in a comment.
  - 4. It cannot hide the workspace name, which appears on every shared item.
  - 5. It cannot keep a guest out of a folder shared with them, and the folder share is the risk the invite screen names.
  - 6. It cannot make an expired guest forget what they read.
  - 7. Nothing here weakens a permission check, and a conflict between a friendlier guest experience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the guests help.
- **Repo placement:** `packages/core/src/permissions/guest.ts` (new).
- **Dependencies:** PRM-800, PRM-806, PRM-808.
- **Acceptance:**
  - [ ] The copy limit is stated.
  - [ ] The identity limit is stated.
  - [ ] The comment limit is stated.
  - [ ] The workspace name limit is stated.
  - [ ] The folder share limit is stated.
  - [ ] The expiry limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
