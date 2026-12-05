# 11.92 A person who changes their own name

People change names. These entries say what updates and what stays as it was written.

### PRM-960 A name change reaches the current view and not the record

- **Parent / sub-features:** children PRM-961 (what updates), PRM-966 (record), PRM-969 (limits)
- **What it does:** A person changes their display name, and the new name appears everywhere the person is shown now, while audit lines keep the name as it was at the time.
- **Rules and edge cases:**
  - 1. The account's display name is the person's own, and a workspace can show a per workspace name that overrides it.
  - 2. Every current view resolves the name when it renders, so a change shows everywhere without a rewrite.
  - 3. Audit lines and comment headers keep the name as recorded, since a record is a record (PRM-460).
  - 4. A test asserts that a change does not rewrite an audit line.
  - 5. The person's id is the key everywhere, so a name change never moves a grant or a mention.
  - 6. A name change shows one line in the workspace activity, so an admin is not surprised by an unfamiliar name.
  - 7. The limits say that a reader can see two names for one person in one list, and the id is what links them.
- **Data:** the display name and the per workspace name.
- **API and events:** the name changed event.
- **UI:** The profile form.
- **Repo placement:** `packages/core/src/permissions/identity.ts` (new).
- **Dependencies:** PRM-010, PRM-460, PRM-961.
- **Acceptance:**
  - [ ] Names resolve at render time.
  - [ ] Audit lines keep the old name.
  - [ ] The no rewrite test exists.
  - [ ] The id is the key.
  - [ ] One activity line appears.
  - [ ] The per workspace name overrides.
  - [ ] The two names limit is stated.
- **Test plan:** a render test, a record test, an id test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no identity name model.
- **Arabic and RTL:** The profile form is Arabic.

### PRM-961 What a name change updates at once

- **Parent / sub-features:** parent PRM-960
- **What it does:** A change updates the member list, item audiences, mentions, assignments, and notices that have not been sent yet.
- **Rules and edge cases:**
  - 1. The member list, the audience lists, and the assignee chips read the current name.
  - 2. A notice queued but not yet sent carries the current name, since it is sent after the change.
  - 3. A notice already sent keeps the name it was sent with.
  - 4. A test asserts that a queued notice uses the new name.
  - 5. A guest's name is the person's own account name, and the guest row shows it (PRM-805).
  - 6. A name change does not resend anything, so no one is notified twice.
  - 7. The limits say that a person who changed their name is still the same account, and no grant is rechecked.
- **Data:** none new.
- **API and events:** none.
- **UI:** The updated views.
- **Repo placement:** `packages/core/src/permissions/identity.ts` (new).
- **Dependencies:** PRM-960, PRM-805, PRM-520.
- **Acceptance:**
  - [ ] Current views update.
  - [ ] A queued notice uses the new name.
  - [ ] A sent notice keeps its name.
  - [ ] The queued test exists.
  - [ ] Guest rows follow.
  - [ ] Nothing is resent.
  - [ ] The same account limit is stated.
- **Test plan:** a view test, a notice test, a guest test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The views are Arabic.

### PRM-962 A name that duplicates another

- **Parent / sub-features:** parent PRM-960
- **What it does:** Two people can share a display name, and the product shows a second distinguishing line where it matters.
- **Rules and edge cases:**
  - 1. The product does not refuse a duplicate name, since names are not unique in the world.
  - 2. Where two people in one workspace share a name, lists show the address's first part as a second line.
  - 3. The second line is only shown when a duplicate exists in that workspace, so most lists stay short.
  - 4. A test asserts that the second line appears for a duplicate and not otherwise.
  - 5. A grant, a mention, and an audit line all use the id, so a duplicate cannot cause a wrong grant.
  - 6. The picker shows the second line whenever the search returns two matches with one name.
  - 7. The limits say that a duplicate name is a real risk in a large workspace, and the address line is the mitigation.
- **Data:** none new.
- **API and events:** none.
- **UI:** The second line.
- **Repo placement:** `packages/core/src/permissions/identity.ts` (new).
- **Dependencies:** PRM-960, PRM-951, PRM-460.
- **Acceptance:**
  - [ ] Duplicates are allowed.
  - [ ] The second line appears on a duplicate.
  - [ ] It is conditional.
  - [ ] The conditional test exists.
  - [ ] Ids carry grants.
  - [ ] The picker shows the line.
  - [ ] The large workspace limit is stated.
- **Test plan:** a duplicate test, a picker test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The second line is Arabic and the address part is Latin.

### PRM-963 A name change by an admin

- **Parent / sub-features:** parent PRM-960; children PRM-410
- **What it does:** An admin can set a per workspace name for a person, and the person can remove it.
- **Rules and edge cases:**
  - 1. The per workspace name is set by a person with the member management grant.
  - 2. The person sees it on their own profile with the reason, and can remove it in one action.
  - 3. The removal does not need an admin, since the name is not the person's own.
  - 4. A test asserts that the person can remove an admin set name.
  - 5. The per workspace name appears in that workspace only and nowhere else.
  - 6. Each set and each removal is one audit line.
  - 7. The limits say that an admin set name is a workspace label and not the person's identity, and the account name stays theirs.
- **Data:** the per workspace name with its reason.
- **API and events:** the workspace name set event.
- **UI:** The profile view with the remove action.
- **Repo placement:** `packages/core/src/permissions/identity.ts` (new).
- **Dependencies:** PRM-960, PRM-410, PRM-961.
- **Acceptance:**
  - [ ] The grant is required to set it.
  - [ ] The reason is shown.
  - [ ] The person can remove it.
  - [ ] The removal test exists.
  - [ ] It is scoped to the workspace.
  - [ ] Both actions are audited.
  - [ ] The label limit is stated.
- **Test plan:** a set test, a removal test, an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The profile view is Arabic.

### PRM-964 A name change while a person is mentioned

- **Parent / sub-features:** parent PRM-960; children PRM-930
- **What it does:** A mention record keeps the id, and the name in an item's text is the text the writer typed and does not change.
- **Rules and edge cases:**
  - 1. A mention is stored as an id, so a later name change does not break the link.
  - 2. The mention renders with the current name, so the item shows who is meant now.
  - 3. A name typed as plain text stays as typed, since the product does not rewrite text (PRM-520).
  - 4. A test asserts that a mention renders the current name.
  - 5. A person mentioned by an old name sees the notice with the current name, since the notice resolves at send.
  - 6. A mention of a person who left the workspace renders as a former member with their last name.
  - 7. The limits say that a reader of an old comment may see a name that no longer matches, and the mention link is the reliable part.
- **Data:** none new.
- **API and events:** none.
- **UI:** The rendered mention.
- **Repo placement:** `packages/core/src/permissions/identity.ts` (new).
- **Dependencies:** PRM-960, PRM-930, PRM-520.
- **Acceptance:**
  - [ ] Mentions store ids.
  - [ ] The current name renders.
  - [ ] Plain text is untouched.
  - [ ] The render test exists.
  - [ ] Notices use the current name.
  - [ ] Former members are marked.
  - [ ] The old comment limit is stated.
- **Test plan:** a render test, a text test, a former member test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The mention renders in Arabic.

### PRM-965 A name change to an empty or long name

- **Parent / sub-features:** parent PRM-960
- **What it does:** A display name cannot be empty, has a stated maximum, and is trimmed of surrounding spaces before it is saved.
- **Rules and edge cases:**
  - 1. An empty name is refused with a stated line.
  - 2. The maximum is eighty characters, which is our number, and the counter appears near the limit.
  - 3. Surrounding spaces are trimmed and inner spaces are kept.
  - 4. A test asserts that an empty name is refused and that spaces are trimmed.
  - 5. A name of only spaces is treated as empty.
  - 6. The product does not restrict the script, so an Arabic name and a Latin name are both accepted.
  - 7. The limits say that a long name can break a narrow list, and the list truncates with the full name on hover and in the details.
- **Data:** none new.
- **API and events:** none.
- **UI:** The name field and its counter.
- **Repo placement:** `packages/core/src/permissions/identity.ts` (new).
- **Dependencies:** PRM-960, PRM-962, PRM-040.
- **Acceptance:**
  - [ ] Empty is refused.
  - [ ] Eighty characters is the maximum.
  - [ ] Spaces are trimmed.
  - [ ] The trim test exists.
  - [ ] Spaces only is empty.
  - [ ] Scripts are unrestricted.
  - [ ] The truncation limit is stated.
- **Test plan:** a validation test, a trim test, a render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The field and the line are Arabic.

### PRM-966 The record of a name change

- **Parent / sub-features:** parent PRM-960
- **What it does:** The record keeps each name a person has used with the time it started, readable by admins.
- **Rules and edge cases:**
  - 1. Each change adds a row with the old name, the new name, and the time.
  - 2. Admins read the record, and the person reads their own.
  - 3. The record is not shown on the item views, so a reader sees one name.
  - 4. A test asserts that two changes produce two rows.
  - 5. The audit log gets one line per change (PRM-460).
  - 6. The record is kept while the account exists and is removed with it (ENC-500).
  - 7. The limits say that the record tells an admin who a former name belonged to, which is what a review needs, and it is not a search index.
- **Data:** the name history rows.
- **API and events:** none.
- **UI:** The admin record view.
- **Repo placement:** `packages/core/src/permissions/identity.ts` (new).
- **Dependencies:** PRM-960, PRM-460, ENC-500.
- **Acceptance:**
  - [ ] One row per change.
  - [ ] Two readers.
  - [ ] Items show one name.
  - [ ] The row count test exists.
  - [ ] Audit lines follow.
  - [ ] Removal follows the account.
  - [ ] The not an index limit is stated.
- **Test plan:** a record test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The record view is Arabic.

### PRM-967 A name change that could impersonate

- **Parent / sub-features:** parent PRM-960
- **What it does:** A name that matches a role label such as owner or admin shows a marker, so a reader is not misled.
- **Rules and edge cases:**
  - 1. A display name that equals a role name gets a marker saying it is a display name, not a role.
  - 2. The role shown next to a person comes from the grant and never from the name.
  - 3. The product does not refuse such a name, since refusing is a naming policy the product does not own.
  - 4. A test asserts that a name equal to a role label shows the marker.
  - 5. The marker appears in the member list, the picker, and the item audience.
  - 6. A name that resembles a product notice, such as a system name, gets the same marker where the product can detect the resemblance.
  - 7. The limits say that the product cannot catch every misleading name, and the role chip is the reliable signal.
- **Data:** none new.
- **API and events:** none.
- **UI:** The marker.
- **Repo placement:** `packages/core/src/permissions/identity.ts` (new).
- **Dependencies:** PRM-960, PRM-962, PRM-040.
- **Acceptance:**
  - [ ] A role name gets a marker.
  - [ ] Roles come from grants.
  - [ ] The name is not refused.
  - [ ] The marker test exists.
  - [ ] Three places show it.
  - [ ] System-like names get it too.
  - [ ] The role chip limit is stated.
- **Test plan:** a marker test, a role source test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is Arabic.

### PRM-968 A name change in an archived workspace

- **Parent / sub-features:** parent PRM-960; children PRM-850
- **What it does:** A person can change their account name while a workspace is archived, and the archived views show the new name.
- **Rules and edge cases:**
  - 1. The account name change is allowed, since it is not a workspace write.
  - 2. An archived workspace's views resolve the current name, so a reader sees the new one.
  - 3. The archived record keeps the old name in its audit lines.
  - 4. A test asserts that an archived view shows the new name.
  - 5. The per workspace name cannot be changed while archived, since that is a workspace write.
  - 6. The change sends no notice, since an archived workspace sends none (PRM-938).
  - 7. The limits say that an archived workspace can show a name its admins never saw, and the record is how they see what changed.
- **Data:** none new.
- **API and events:** none.
- **UI:** The archived view.
- **Repo placement:** `packages/core/src/permissions/identity.ts` (new).
- **Dependencies:** PRM-960, PRM-850, PRM-938.
- **Acceptance:**
  - [ ] The account name can change.
  - [ ] Archived views show it.
  - [ ] Audit lines keep the old name.
  - [ ] The archived view test exists.
  - [ ] The per workspace name is frozen.
  - [ ] No notice is sent.
  - [ ] The record limit is stated.
- **Test plan:** an archive test, a record test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The archived view is Arabic.

### PRM-969 What a name change cannot promise

- **Parent / sub-features:** parent PRM-960
- **What it does:** The limits are stated, because a name change feels like it erases the old one.
- **Rules and edge cases:**
  - 1. It cannot rewrite audit lines, comments, or notices already sent.
  - 2. It cannot erase the name history, which admins can read.
  - 3. It cannot prevent another person from choosing the same name.
  - 4. It cannot stop a reader from seeing an old name in an old line and a new name in a current list.
  - 5. It cannot change a per workspace name that an admin set, since the person removes that instead.
  - 6. It cannot make a person unrecognizable to someone who knows their address, which some views show.
  - 7. Nothing here weakens a permission check, and a conflict between a display convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the profile help.
- **Repo placement:** `packages/core/src/permissions/identity.ts` (new).
- **Dependencies:** PRM-960, PRM-966, PRM-962.
- **Acceptance:**
  - [ ] The no rewrite limit is stated.
  - [ ] The history limit is stated.
  - [ ] The duplicate limit is stated.
  - [ ] The two names limit is stated.
  - [ ] The admin name limit is stated.
  - [ ] The address limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
