# 11.77 A status page the public can read

A status page is the one page a workspace publishes to everyone. These entries say who writes it, what it can say, and what it must never include.

### PRM-810 A status page has its own editors

- **Parent / sub-features:** children PRM-811 (content), PRM-816 (incidents), PRM-819 (limits)
- **What it does:** A status page is written by people given the status editor role, and that role grants nothing else in the workspace.
- **Rules and edge cases:**
  - 1. The status editor role is separate from admin and can be granted to a person who has no other access.
  - 2. A status editor can publish, edit, and unpublish a status post, and cannot read any workspace item.
  - 3. The page carries the workspace name and the editor names only when the workspace chooses to show them.
  - 4. A test asserts that a status editor is denied a read of a workspace item.
  - 5. A page is either public or unlisted, and the choice is shown on the page settings.
  - 6. Every publish is recorded with the editor and the time, and the record is kept for a year.
  - 7. The limits say that a public page is readable by anyone with the address and by search engines when the workspace allows indexing.
- **Data:** the editor role and the publish record.
- **API and events:** the status published event.
- **UI:** The page settings with the public or unlisted choice.
- **Repo placement:** `packages/core/src/permissions/status.ts` (new).
- **Dependencies:** PRM-010, PRM-020, PRM-811.
- **Acceptance:**
  - [ ] The role is separate from admin.
  - [ ] It grants no item access.
  - [ ] Editor names are optional.
  - [ ] The item denial test exists.
  - [ ] Public and unlisted are offered.
  - [ ] Publishes are recorded for a year.
  - [ ] The indexing limit is stated.
- **Test plan:** a role test, a publish test, a settings test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` with no status editor role.
- **Arabic and RTL:** The page settings are Arabic and the page body follows the editor's direction.

### PRM-811 What a status post may contain

- **Parent / sub-features:** parent PRM-810
- **What it does:** A status post carries a state, a short body, and a time, and the editor cannot attach a workspace item to it.
- **Rules and edge cases:**
  - 1. The state is one of four fixed words, and the body is limited to 2000 characters.
  - 2. An attachment is not offered, since an attachment would be a workspace item on a public page.
  - 3. A link in the body is shown as text and not made clickable, so a post cannot redirect a reader.
  - 4. A test asserts that a body with a link renders it as text.
  - 5. The body is plain text with line breaks and no formatting, which keeps the page simple and the render safe.
  - 6. The time shown is the publish time and not an editable field.
  - 7. The limits say that a reader can copy a body, and a post cannot be unpublished from a copy.
- **Data:** the post row.
- **API and events:** none.
- **UI:** The four states and the plain body field.
- **Repo placement:** `packages/core/src/permissions/status.ts` (new).
- **Dependencies:** PRM-810, PRM-600, PRM-520.
- **Acceptance:**
  - [ ] Four states exist.
  - [ ] The body caps at 2000 characters.
  - [ ] No attachment is offered.
  - [ ] The link as text test exists.
  - [ ] The body is plain text.
  - [ ] The time is not editable.
  - [ ] The copy limit is stated.
- **Test plan:** a body test, a link test, a state test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/bounded-body.ts` bounds bodies, and no status post exists.
- **Arabic and RTL:** The four states are Arabic words.

### PRM-812 A status post that names a customer

- **Parent / sub-features:** parent PRM-810
- **What it does:** The editor sees a warning when a post contains a word from the workspace's own member names or an address, since a public page cannot be taken back.
- **Rules and edge cases:**
  - 1. The check runs on the client before publish and looks for member display names and email addresses.
  - 2. A match shows a warning naming the matched word and asking for a confirmation.
  - 3. The confirmation is required once per publish, and the publish record notes that it was given.
  - 4. A test asserts that a post with a member name requires confirmation.
  - 5. The check does not send the body anywhere, since it runs on the client.
  - 6. The warning does not block, since a post may legitimately name a person who agreed.
  - 7. The limits say that the check misses a name that is spelled differently and misses any other identifying detail.
- **Data:** the confirmation flag on the publish.
- **API and events:** none.
- **UI:** The warning with the matched word.
- **Repo placement:** `packages/core/src/permissions/status.ts` (new).
- **Dependencies:** PRM-810, PRM-811, PRM-742.
- **Acceptance:**
  - [ ] The check covers names and addresses.
  - [ ] A match names the word.
  - [ ] Confirmation is recorded.
  - [ ] The confirmation test exists.
  - [ ] The check is client side.
  - [ ] It does not block.
  - [ ] The miss limit is stated.
- **Test plan:** a name test, a confirmation test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning is Arabic and the matched word keeps its direction.

### PRM-813 A status post written in a hurry

- **Parent / sub-features:** parent PRM-810
- **What it does:** A post can be saved as a draft and published later, and a draft is never visible on the public page.
- **Rules and edge cases:**
  - 1. A draft is stored and visible to status editors only.
  - 2. The public page shows the last published post and not a draft, so a draft cannot leak by being saved.
  - 3. A draft older than 30 days shows an age note on the editor's list.
  - 4. A test asserts that a saved draft does not change the public page.
  - 5. Publishing a draft replaces the published post, and the previous post stays in the page's history.
  - 6. A draft can be deleted by its author and by any status editor.
  - 7. The limits say that a draft is a full post in the workspace and is covered by the workspace's own retention, which the help states.
- **Data:** the draft state.
- **API and events:** none.
- **UI:** The draft list with the age note.
- **Repo placement:** `packages/core/src/permissions/status.ts` (new).
- **Dependencies:** PRM-810, PRM-811, PRM-430.
- **Acceptance:**
  - [ ] A draft is editor visible only.
  - [ ] The public page ignores drafts.
  - [ ] A 30 day age note exists.
  - [ ] The draft test exists.
  - [ ] Publishing keeps the previous post in history.
  - [ ] Any editor can delete a draft.
  - [ ] The retention limit is stated.
- **Test plan:** a draft test, a publish test, a history test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The age note is Arabic.

### PRM-814 A status page for a workspace that shares one

- **Parent / sub-features:** parent PRM-810
- **What it does:** A workspace can point its status page at a page shared with other workspaces, and the shared page's editors are named on it.
- **Rules and edge cases:**
  - 1. A shared page has editors from each workspace, and each workspace's admin can remove its own editors and not another's.
  - 2. The page shows the workspaces it covers, and a post can be scoped to one workspace or to all.
  - 3. A post scoped to one workspace is visible only when the reader arrives from that workspace's link.
  - 4. A test asserts that a scoped post is hidden from the other workspace's link.
  - 5. The scoping is a reader convenience and not a secret, and the help says so.
  - 6. A workspace leaving the shared page removes its name from the page and its editors, and the posts stay with the page.
  - 7. The limits say that a reader with both links sees both scopes, and the product cannot tell which link a person used after the fact.
- **Data:** the page membership and the post scope.
- **API and events:** the page membership changed event.
- **UI:** The covered workspaces on the page.
- **Repo placement:** `packages/core/src/permissions/status.ts` (new).
- **Dependencies:** PRM-810, PRM-020, PRM-811.
- **Acceptance:**
  - [ ] Each admin controls its own editors.
  - [ ] The page names the workspaces.
  - [ ] A scoped post shows on its own link only.
  - [ ] The scope test exists.
  - [ ] The help says scoping is not a secret.
  - [ ] Leaving removes name and editors.
  - [ ] The both links limit is stated.
- **Test plan:** a scoping test, an editor test, a leave test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The page names keep their direction and the labels are Arabic.

### PRM-815 A status page that search engines find

- **Parent / sub-features:** parent PRM-810
- **What it does:** Indexing is off by default, and turning it on is a workspace choice recorded with the actor.
- **Rules and edge cases:**
  - 1. The default is no indexing, and the page sends the header that asks a crawler not to index.
  - 2. Turning indexing on is available to an admin and is recorded with the actor and the time.
  - 3. Turning it off again does not remove a page that was already indexed, and the settings say so.
  - 4. A test asserts that the default page sends the no index header.
  - 5. An unlisted page never allows indexing, since the point of unlisted is to stay unfound.
  - 6. The settings show the current indexing state in one line on the page itself, so a reader can see it.
  - 7. The limits say that the product cannot remove a copy from a search engine's cache.
- **Data:** the indexing setting.
- **API and events:** the indexing changed event.
- **UI:** The one line on the page and the setting.
- **Repo placement:** `packages/core/src/permissions/status.ts` (new).
- **Dependencies:** PRM-810, PRM-811, PRM-520.
- **Acceptance:**
  - [ ] No indexing is the default.
  - [ ] Turning it on is recorded.
  - [ ] Turning it off does not unindex.
  - [ ] The header test exists.
  - [ ] Unlisted never indexes.
  - [ ] The state is shown on the page.
  - [ ] The cache limit is stated.
- **Test plan:** a header test, a setting test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The one line is Arabic.

### PRM-816 An incident that runs for days

- **Parent / sub-features:** parent PRM-810
- **What it does:** An incident is a series of updates under one heading, and each update is appended rather than replacing the last.
- **Rules and edge cases:**
  - 1. The incident has a title, a start time, a state, and a list of updates in time order.
  - 2. An update cannot edit or delete an earlier update, since a reader may have seen it.
  - 3. A resolved state requires one final update, and the page refuses to mark resolved without it.
  - 4. A test asserts that an earlier update cannot be removed.
  - 5. The incident's total time is shown as the difference between the start and the resolution, to the minute.
  - 6. An update can correct an earlier one, and a correction says it is a correction in the body.
  - 7. The limits say that a correction cannot erase what a reader already saw, and the page keeps both.
- **Data:** the incident and its updates.
- **API and events:** the incident updated event.
- **UI:** The update list in time order.
- **Repo placement:** `packages/core/src/permissions/status.ts` (new).
- **Dependencies:** PRM-810, PRM-811, PRM-420.
- **Acceptance:**
  - [ ] The incident has four fields and ordered updates.
  - [ ] Updates cannot be edited or deleted.
  - [ ] Resolved needs a final update.
  - [ ] The removal refusal test exists.
  - [ ] The duration is shown to the minute.
  - [ ] Corrections say they are corrections.
  - [ ] The correction limit is stated.
- **Test plan:** an update test, a resolve test, a duration test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The update list is Arabic and times use Arabic digits.

### PRM-817 A status page that contradicts the workspace

- **Parent / sub-features:** parent PRM-810
- **What it does:** The page's own record is the source for what it said, and a workspace report cannot overwrite it.
- **Rules and edge cases:**
  - 1. The page keeps every published version with its time, and an admin cannot delete a version.
  - 2. An admin can unpublish the page, which removes it from the public address and keeps the versions.
  - 3. The versions are visible to workspace admins and to status editors.
  - 4. A test asserts that a published version cannot be deleted.
  - 5. An unpublish is recorded with the actor and the time and shows on the public address as a plain not found.
  - 6. The versions are kept for a year and then removed, per the audit retention rule (PRM-420).
  - 7. The limits say that a reader who copied a version keeps it, and the record only shows what the page said.
- **Data:** the version rows.
- **API and events:** the page unpublished event.
- **UI:** The version list for admins.
- **Repo placement:** `packages/core/src/permissions/status.ts` (new).
- **Dependencies:** PRM-810, PRM-420, PRM-816.
- **Acceptance:**
  - [ ] Versions are kept with times.
  - [ ] They cannot be deleted.
  - [ ] Unpublishing keeps them.
  - [ ] The deletion refusal test exists.
  - [ ] Unpublish shows not found.
  - [ ] Retention is a year.
  - [ ] The copy limit is stated.
- **Test plan:** a version test, an unpublish test, a retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The version list is Arabic.

### PRM-818 A status editor who leaves

- **Parent / sub-features:** parent PRM-810
- **What it does:** A status editor's access ends with their membership, and their published posts stay attributed.
- **Rules and edge cases:**
  - 1. Removing the person's membership removes the status editor role with it.
  - 2. Their published posts stay, attributed to their name, and the page shows the name as it was at publish time.
  - 3. A draft they left stays and is editable by any other status editor.
  - 4. A test asserts that a removed person cannot publish.
  - 5. The removal is recorded, and the page's editor list drops the name.
  - 6. A workspace with no status editor shows a warning to its admins, and the page stays as it was.
  - 7. The limits say that a name on an old post can identify a person who has left, and unpublishing the post is the only remedy.
- **Data:** the editor list.
- **API and events:** the editor removed event.
- **UI:** The warning for no editor.
- **Repo placement:** `packages/core/src/permissions/status.ts` (new).
- **Dependencies:** PRM-810, PRM-813, PRM-781.
- **Acceptance:**
  - [ ] The role goes with the membership.
  - [ ] Posts stay with the publish time name.
  - [ ] Drafts stay editable.
  - [ ] The publish refusal test exists.
  - [ ] The removal is recorded.
  - [ ] No editor warns admins.
  - [ ] The name limit is stated.
- **Test plan:** a removal test, a draft test, a warning test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning is Arabic.

### PRM-819 What a status page cannot promise

- **Parent / sub-features:** parent PRM-810
- **What it does:** The limits are stated, because a public page is the easiest place to leak by accident.
- **Rules and edge cases:**
  - 1. It cannot stop a reader from copying a post before it is corrected or unpublished.
  - 2. It cannot keep a search engine from holding a page it already indexed.
  - 3. It cannot detect every identifying detail, and its check is a word list.
  - 4. It cannot keep an unlisted address from being shared, since an unlisted page is only unlisted.
  - 5. It cannot show a reader the workspace's internal record, and the page is a separate record.
  - 6. It cannot keep a scoped post from a reader who holds both workspace links.
  - 7. Nothing here weakens a permission check, and a conflict between a richer public page and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the status help.
- **Repo placement:** `packages/core/src/permissions/status.ts` (new).
- **Dependencies:** PRM-810, PRM-815, PRM-817.
- **Acceptance:**
  - [ ] The copy limit is stated.
  - [ ] The indexing limit is stated.
  - [ ] The detection limit is stated.
  - [ ] The unlisted limit is stated.
  - [ ] The separate record limit is stated.
  - [ ] The scoped post limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
