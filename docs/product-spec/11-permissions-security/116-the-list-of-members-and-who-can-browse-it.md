# 11.116 The list of members and who can browse it

A member list is useful and it is a map of a workspace. These entries say who may see it.

### PRM-1178 The member list has a reader audience

- **Parent / sub-features:** children PRM-1179, PRM-1180, PRM-1181, PRM-1185
- **What it does:** The list of members is readable by members by default, and a workspace owner can narrow it to owners and leads.
- **Rules and edge cases:**
  - 1. The setting has three values: all members, leads and owners, owners only.
  - 2. A guest never sees the list.
  - 3. A test asserts that a guest request for the list returns the same answer as an empty list.
  - 4. A narrowed list still lets a person find themself.
  - 5. A person can still mention another by exact handle when the list is narrowed.
  - 6. The setting applies at once.
  - 7. The limits say that a mention can confirm that a handle exists.
- **Data:** the list setting.
- **API and events:** member list setting changed event.
- **UI:** The member list.
- **Repo placement:** `packages/core/src/permissions/directory.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1179, PRM-1180, PRM-1181, PRM-1185
- **Acceptance:**
  - [ ] Three values exist.
  - [ ] Guests see nothing.
  - [ ] The empty test exists.
  - [ ] People find themselves.
  - [ ] Exact mentions work.
  - [ ] The change is immediate.
  - [ ] The confirm limit is stated.
- **Test plan:** a setting test, a guest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no directory module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1179 Groups and their members

- **Parent / sub-features:** parent PRM-1178
- **What it does:** The members of a group are visible to the group and the group's leads, and the group name is visible to all who can see the list.
- **Rules and edge cases:**
  - 1. A group's member list follows the group's own setting.
  - 2. A person can see the groups they are in.
  - 3. A test asserts that a non member cannot list a group's members.
  - 4. A group of one is allowed.
  - 5. A hidden group does not show in the list for a non member.
  - 6. The limits say that a shared item can show that a group has access.
- **Data:** a visibility value on the group.
- **API and events:** group list viewed event.
- **UI:** The group page.
- **Repo placement:** `packages/core/src/permissions/directory.ts` (new).
- **Dependencies:** PRM-1178
- **Acceptance:**
  - [ ] Members follow the group setting.
  - [ ] People see their groups.
  - [ ] The non member test exists.
  - [ ] A group of one is allowed.
  - [ ] Hidden groups stay hidden.
  - [ ] The shared item limit is stated.
- **Test plan:** a group test, a hidden test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1180 Counting members

- **Parent / sub-features:** parent PRM-1178
- **What it does:** The number of members is shown to members and rounded for outsiders.
- **Rules and edge cases:**
  - 1. Members see the exact count.
  - 2. An outside view such as a public page shows no count.
  - 3. A test asserts that a public page has no member count.
  - 4. A pending invite is not counted.
  - 5. A removed person is not counted after 24 hours, our number.
  - 6. The limits say that a count shows growth over time.
- **Data:** none.
- **API and events:** none.
- **UI:** The count line.
- **Repo placement:** `packages/core/src/permissions/directory.ts` (new).
- **Dependencies:** PRM-1178
- **Acceptance:**
  - [ ] Members see the exact count.
  - [ ] Public pages show none.
  - [ ] The test exists.
  - [ ] Invites are not counted.
  - [ ] Removal counts after 24 hours.
  - [ ] The growth limit is stated.
- **Test plan:** a count test, an invite test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1181 Pending invitations

- **Parent / sub-features:** parent PRM-1178
- **What it does:** A pending invite is visible to the inviter and to people who can manage members, and not to the invitee's colleagues.
- **Rules and edge cases:**
  - 1. The list shows the address, the role, and the date.
  - 2. The address is masked for people without the member management grant.
  - 3. A test asserts that a masked address shows only the domain.
  - 4. An invite expires after 14 days, our number.
  - 5. A re invite replaces the old one.
  - 6. The limits say that an inviter can say who was invited.
- **Data:** an invite row.
- **API and events:** invite listed event.
- **UI:** The invite list.
- **Repo placement:** `packages/core/src/permissions/directory.ts` (new).
- **Dependencies:** PRM-1178, PRM-410
- **Acceptance:**
  - [ ] The list has three facts.
  - [ ] Addresses are masked.
  - [ ] The mask test exists.
  - [ ] Invites expire at 14 days.
  - [ ] Re invites replace.
  - [ ] The inviter limit is stated.
- **Test plan:** a mask test, an expiry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1182 Exporting the member list

- **Parent / sub-features:** parent PRM-1178
- **What it does:** Only a person with the member management grant can export the list, and the export is logged.
- **Rules and edge cases:**
  - 1. The export holds name, role, and join date.
  - 2. It holds no contact field unless the field audience allows it.
  - 3. A test asserts that a private contact field is not exported.
  - 4. The export is one entry in the audit record.
  - 5. A large export over 5,000 rows is made as a file and not shown on screen.
  - 6. The limits say that an exported list is a copy.
- **Data:** none.
- **API and events:** member list exported event.
- **UI:** The export button.
- **Repo placement:** `packages/core/src/permissions/directory.ts` (new).
- **Dependencies:** PRM-1178, PRM-1130
- **Acceptance:**
  - [ ] Exports hold three facts.
  - [ ] Private fields are excluded.
  - [ ] The test exists.
  - [ ] The export is recorded.
  - [ ] Large exports are files.
  - [ ] The copy limit is stated.
- **Test plan:** an export test, a field test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1183 Role labels on the list

- **Parent / sub-features:** parent PRM-1178
- **What it does:** The list shows roles as labels, and a person without the right to see roles sees none.
- **Rules and edge cases:**
  - 1. A role label is a word, not a list of grants.
  - 2. A person can see their own role always.
  - 3. A test asserts that a member without the setting sees no other roles.
  - 4. A custom role name is shown as written.
  - 5. A change to a role updates the label within a minute.
  - 6. The limits say that a role name can hint at powers.
- **Data:** the roles view setting.
- **API and events:** none.
- **UI:** The role column.
- **Repo placement:** `packages/core/src/permissions/directory.ts` (new).
- **Dependencies:** PRM-1178
- **Acceptance:**
  - [ ] Labels are words.
  - [ ] Own role is always shown.
  - [ ] The test exists.
  - [ ] Custom names show.
  - [ ] Labels update within a minute.
  - [ ] The hint limit is stated.
- **Test plan:** a label test, a setting test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1184 Searching for a person by email

- **Parent / sub-features:** parent PRM-1178
- **What it does:** A search by email finds a person only if they allowed it, and it never confirms that an address has an account elsewhere.
- **Rules and edge cases:**
  - 1. A search by email returns a person only inside the workspace.
  - 2. A person can hide their email from search.
  - 3. A test asserts that a hidden email matches nothing.
  - 4. A search for an unknown address returns the same answer as a hidden one.
  - 5. The search is limited to 30 queries an hour per person, our number.
  - 6. The limits say that an invite can still tell the inviter that an account exists.
- **Data:** a search permission.
- **API and events:** people searched event.
- **UI:** The people search.
- **Repo placement:** `packages/core/src/permissions/directory.ts` (new).
- **Dependencies:** PRM-1178, PRM-1179
- **Acceptance:**
  - [ ] Search stays inside the workspace.
  - [ ] Emails can be hidden.
  - [ ] The hidden test exists.
  - [ ] Answers match for unknown and hidden.
  - [ ] The limit is 30 per hour.
  - [ ] The invite limit is stated.
- **Test plan:** a hidden test, a rate test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1185 What this cannot promise

- **Parent / sub-features:** parent PRM-1178
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A member list cannot hide that a workspace has members.
  - 2. A member list cannot stop an exact mention from confirming a handle.
  - 3. A member list cannot keep a screenshot private.
  - 4. A member list cannot hide growth from people who count.
  - 5. A member list cannot hide a role from the person who has it.
  - 6. A member list cannot hide an invite from the person invited.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/directory.ts` (new).
- **Dependencies:** PRM-1178
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
