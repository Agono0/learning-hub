# 11.102 A folder shared with a partner company

A partner needs a folder for a project. These entries say how an outside audience is bounded.

### PRM-1060 A partner folder has an end date

- **Parent / sub-features:** children PRM-1061 (folder), PRM-1066 (record), PRM-1069 (limits)
- **What it does:** A folder shared with a partner company carries an end date, and the folder's outside grants stop on that date without anyone acting.
- **Rules and edge cases:**
  - 1. The end date is required when a folder's audience includes a guest from outside the workspace, and the longest offered period is one year, which is our number.
  - 2. At the end date the outside grants stop, and the folder stays readable to the workspace's members.
  - 3. A test asserts that an outside grant stops at the end date.
  - 4. The owner can extend the date, and each extension is recorded with a reason.
  - 5. A reminder goes to the owner seven days before the end (PRM-751).
  - 6. An item inside the folder inherits the folder's end date unless it has its own, and the earlier date applies.
  - 7. The limits say that an end date is a promise the product keeps on its own side, and a partner who copied a file keeps the copy.
- **Data:** the end date on the folder.
- **API and events:** the partner folder created event.
- **UI:** The end date field.
- **Repo placement:** `packages/core/src/permissions/partner.ts` (new).
- **Dependencies:** PRM-010, PRM-800, PRM-1061.
- **Acceptance:**
  - [ ] The end date is required.
  - [ ] One year is the maximum.
  - [ ] The stop test exists.
  - [ ] Extensions are recorded.
  - [ ] A seven day reminder goes out.
  - [ ] The earlier date wins.
  - [ ] The copy limit is stated.
- **Test plan:** an end date test, a reminder test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no partner model.
- **Arabic and RTL:** The field is Arabic.

### PRM-1061 Who counts as a partner guest

- **Parent / sub-features:** parent PRM-1060
- **What it does:** A partner guest is a guest whose address domain is not the workspace's own, and the product says which domains a workspace treats as its own.
- **Rules and edge cases:**
  - 1. The workspace's owner lists its own domains, and an address outside them is an outside guest.
  - 2. An empty domain list means every guest is an outside guest, which is the default.
  - 3. A test asserts that a guest from a listed domain is not an outside guest.
  - 4. The list is per workspace and not global, since two workspaces can treat different domains as their own.
  - 5. A change to the list does not reclassify existing grants, so a person stays what they were when granted.
  - 6. The folder screen names each guest's class, so an owner sees who is outside.
  - 7. The limits say that a domain is a weak signal, since a partner can use a shared domain, and the class is a label for the owner.
- **Data:** the domain list.
- **API and events:** none.
- **UI:** The domain list on the settings screen.
- **Repo placement:** `packages/core/src/permissions/partner.ts` (new).
- **Dependencies:** PRM-1060, PRM-800, PRM-410.
- **Acceptance:**
  - [ ] Own domains are listed.
  - [ ] An empty list makes every guest outside.
  - [ ] The classification test exists.
  - [ ] The list is per workspace.
  - [ ] Existing grants are not reclassified.
  - [ ] The class is shown.
  - [ ] The weak signal limit is stated.
- **Test plan:** a classification test, a list test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1062 A partner folder that holds a contract

- **Parent / sub-features:** parent PRM-1060
- **What it does:** A partner folder's items can be marked as partner visible, and the mark keeps an item out of the workspace's internal search.
- **Rules and edge cases:**
  - 1. The mark is on the item and says that an outside person can read it.
  - 2. A marked item does not appear in the workspace's internal search for members who are not on the folder, per the search rule (PRM-991).
  - 3. A test asserts that a marked item is absent from a member's search when they are not on the folder.
  - 4. The mark is shown on the item's header, so a writer knows before adding a comment.
  - 5. A comment on a marked item is readable by the outside audience, and the comment box says so.
  - 6. The mark is removed when the outside grants end, since nothing outside can read it then (PRM-1060).
  - 7. The limits say that the mark is a warning and not a control, and the grants are the control.
- **Data:** the partner visible mark.
- **API and events:** none.
- **UI:** The mark on the header.
- **Repo placement:** `packages/core/src/permissions/partner.ts` (new).
- **Dependencies:** PRM-1060, PRM-991, PRM-520.
- **Acceptance:**
  - [ ] The mark exists.
  - [ ] Search excludes it for others.
  - [ ] The search test exists.
  - [ ] The mark is on the header.
  - [ ] The comment box says so.
  - [ ] The mark clears with the grants.
  - [ ] The warning limit is stated.
- **Test plan:** a search test, a header test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The mark is Arabic.

### PRM-1063 A partner who asks for a wider audience

- **Parent / sub-features:** parent PRM-1060
- **What it does:** A partner guest cannot add another outside person, and the request goes to the folder's owner.
- **Rules and edge cases:**
  - 1. The share action is not offered to a guest, per the guest rule (PRM-801).
  - 2. The guest can ask the owner, and the request names the folder and the person's address.
  - 3. A test asserts that a guest sees no share action on a partner folder.
  - 4. The owner's grant of a new outside guest also carries the folder's end date (PRM-1060).
  - 5. A request from a partner for a person inside the workspace's own domains is refused with a stated line, since that person needs an invitation (PRM-992).
  - 6. The request is recorded and shown on the folder's partner list.
  - 7. The limits say that a partner's reach grows only by the owner's grant, and the request path is how they ask.
- **Data:** the partner request record.
- **API and events:** the partner access requested event.
- **UI:** The request action.
- **Repo placement:** `packages/core/src/permissions/partner.ts` (new).
- **Dependencies:** PRM-1060, PRM-801, PRM-992.
- **Acceptance:**
  - [ ] Guests see no share action.
  - [ ] A request reaches the owner.
  - [ ] The absent action test exists.
  - [ ] A new guest carries the end date.
  - [ ] An inside address is refused.
  - [ ] The request is recorded.
  - [ ] The owner grant limit is stated.
- **Test plan:** an absent action test, a request test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The request is Arabic.

### PRM-1064 A partner folder at the end date

- **Parent / sub-features:** parent PRM-1060
- **What it does:** At the end date the outside grants stop, and the partner gets one line saying the folder closed.
- **Rules and edge cases:**
  - 1. The line goes to each outside guest once, and it names the folder.
  - 2. The line says that the person can ask the owner for a new period, so the path is not closed.
  - 3. A test asserts that the line is sent once per guest.
  - 4. The folder's items stay, and the workspace's members keep their access.
  - 5. The partner visible mark clears, per the mark rule (PRM-1062).
  - 6. The owner sees the closure in the folder's activity and can extend it after the fact, which reopens the grants.
  - 7. The limits say that a closure is the product's own action and the partner's copies are outside it.
- **Data:** none new.
- **API and events:** the partner folder closed event.
- **UI:** The line.
- **Repo placement:** `packages/core/src/permissions/partner.ts` (new).
- **Dependencies:** PRM-1060, PRM-1062, PRM-1061.
- **Acceptance:**
  - [ ] One line per guest.
  - [ ] The request path is named.
  - [ ] The line test exists.
  - [ ] Members keep access.
  - [ ] The mark clears.
  - [ ] An extension reopens the grants.
  - [ ] The copies limit is stated.
- **Test plan:** a closure test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1065 A partner folder that holds a vault item

- **Parent / sub-features:** parent PRM-1060; children ENC-560
- **What it does:** A vault item in a partner folder is readable by the partner only through the item's own grant, and the folder does not open a vault.
- **Rules and edge cases:**
  - 1. The vault item's grant names the partner guest, and the folder grant alone does not open it (ENC-940).
  - 2. The partner opens it with their own key, which the vault item's wrap provides (ENC-675).
  - 3. A test asserts that a folder grant alone does not open a vault item.
  - 4. The end date applies to the vault item's grant as well, per the folder rule (PRM-1060).
  - 5. A partner who is removed from the folder loses the vault item's wrap, which triggers a rotation (ENC-943).
  - 6. The item's help says that a partner can read it and cannot copy it, per the copy rule (ENC-964).
  - 7. The limits say that a vault item's protection ends at the screen, and a partner's photograph is outside it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The item's grant list.
- **Repo placement:** `packages/core/src/permissions/partner.ts` (new).
- **Dependencies:** PRM-1060, ENC-940, ENC-943.
- **Acceptance:**
  - [ ] The item grant is required.
  - [ ] The partner uses their own key.
  - [ ] The folder only test exists.
  - [ ] The end date applies.
  - [ ] Removal rotates the value.
  - [ ] The help states the copy limit.
  - [ ] The screen limit is stated.
- **Test plan:** a grant test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1066 The record of a partner folder

- **Parent / sub-features:** parent PRM-1060
- **What it does:** The record keeps the outside guests, their domains, the end date, and each extension, and the owner and admins read it.
- **Rules and edge cases:**
  - 1. The record has the guest list with each address domain, the end date, and each extension with its reason.
  - 2. The owner and the folder's admins read it.
  - 3. A test asserts that an extension's reason is recorded.
  - 4. The audit log gets one line per outside grant and one per extension (PRM-460).
  - 5. The record is kept for two years after the folder closes, which is our number, since a partner question can come later.
  - 6. The record is exported as a table for a partner review, with the same fields and no item text.
  - 7. The limits say that the record is the answer to who from outside could read the folder, and it cannot say who did.
- **Data:** the partner record.
- **API and events:** none.
- **UI:** The record view.
- **Repo placement:** `packages/core/src/permissions/partner.ts` (new).
- **Dependencies:** PRM-1060, PRM-460, PRM-1064.
- **Acceptance:**
  - [ ] Domains and dates are recorded.
  - [ ] Two audiences can read it.
  - [ ] The reason test exists.
  - [ ] Audit lines follow.
  - [ ] Two years is stated.
  - [ ] An export exists.
  - [ ] The who did limit is stated.
- **Test plan:** a record test, an export test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The view is Arabic.

### PRM-1067 A partner folder in a workspace that is archived

- **Parent / sub-features:** parent PRM-1060; children PRM-850
- **What it does:** An archive ends every outside grant at once, and the partner gets one line per folder.
- **Rules and edge cases:**
  - 1. The archive ends the outside grants, since an archived workspace is read only and a partner's read is a read of content that must not change.
  - 2. The partner gets one line per folder and not one per item (PRM-864).
  - 3. A test asserts that an archive ends outside grants.
  - 4. The record keeps the closure time and the archive as the reason.
  - 5. An unarchive does not reopen the outside grants, and the owner sets a new end date (PRM-1060).
  - 6. The workspace's members keep their read access while archived.
  - 7. The limits say that an archive is a hard stop for an outside audience, and reopening is a decision.
- **Data:** none new.
- **API and events:** the partner folder closed event.
- **UI:** The line.
- **Repo placement:** `packages/core/src/permissions/partner.ts` (new).
- **Dependencies:** PRM-1060, PRM-850, PRM-864.
- **Acceptance:**
  - [ ] The archive ends the grants.
  - [ ] One line per folder.
  - [ ] The archive test exists.
  - [ ] The record names the reason.
  - [ ] No reopen on unarchive.
  - [ ] Members keep access.
  - [ ] The hard stop limit is stated.
- **Test plan:** an archive test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1068 A partner who leaves their company

- **Parent / sub-features:** parent PRM-1060
- **What it does:** A partner guest's access is tied to the address, and the owner can remove one address or a whole domain in one action.
- **Rules and edge cases:**
  - 1. The removal by domain lists the affected addresses and needs one confirmation.
  - 2. The removed addresses get one line each, or one line per folder where they share a folder (PRM-864).
  - 3. A test asserts that a domain removal removes every matching grant.
  - 4. A removed address's vault wraps are removed, per the rotation rule (ENC-943).
  - 5. A removal does not delete the partner's comments, which are the item's history (PRM-1011).
  - 6. The record names the domain removal and the count.
  - 7. The limits say that the product cannot know that a person left a company, and the owner's removal is the answer.
- **Data:** none new.
- **API and events:** the partner removed event.
- **UI:** The domain removal action.
- **Repo placement:** `packages/core/src/permissions/partner.ts` (new).
- **Dependencies:** PRM-1060, ENC-943, PRM-1011.
- **Acceptance:**
  - [ ] Domain removal lists addresses.
  - [ ] One confirmation is needed.
  - [ ] The removal test exists.
  - [ ] Wraps are removed.
  - [ ] Comments stay.
  - [ ] The record names the removal.
  - [ ] The cannot know limit is stated.
- **Test plan:** a domain removal test, a wrap test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The action is Arabic.

### PRM-1069 What a partner folder cannot promise

- **Parent / sub-features:** parent PRM-1060
- **What it does:** The limits are stated, because an outside audience feels contained by a folder.
- **Rules and edge cases:**
  - 1. It cannot recall a file a partner copied or downloaded.
  - 2. It cannot know that a person left a company, and the owner's removal is the only path.
  - 3. It cannot keep a partner from photographing a screen.
  - 4. It cannot treat a domain as proof of an organization, since a partner can share a domain.
  - 5. It cannot keep a partner's comments out of the item's history.
  - 6. It cannot reopen an outside grant after an archive without a new decision.
  - 7. Nothing here weakens a permission check, and a conflict between a partner's convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the partner help.
- **Repo placement:** `packages/core/src/permissions/partner.ts` (new).
- **Dependencies:** PRM-1060, PRM-1064, PRM-1068.
- **Acceptance:**
  - [ ] The copy limit is stated.
  - [ ] The departure limit is stated.
  - [ ] The screen limit is stated.
  - [ ] The domain limit is stated.
  - [ ] The comment limit is stated.
  - [ ] The archive limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
