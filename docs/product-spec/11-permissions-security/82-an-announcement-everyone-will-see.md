# 11.82 An announcement everyone will see

An announcement is the one message every member reads. These entries say who may post, who can answer, and how it is counted.

### PRM-860 An announcement is posted by an admin

- **Parent / sub-features:** children PRM-861 (audience), PRM-866 (answers), PRM-869 (limits)
- **What it does:** Only a workspace admin can post an announcement, and the post is one message with no thread.
- **Rules and edge cases:**
  - 1. The post permission is the admin role, and there is no separate announcer role.
  - 2. An announcement cannot be edited after it is posted, since a reader may have acted on it.
  - 3. A correction is a new announcement that names the one it corrects, in one line.
  - 4. A test asserts that a non admin cannot post.
  - 5. The post names its author and the time, and the author cannot be hidden.
  - 6. Deleting an announcement is allowed to an admin and recorded, and the item is removed from every reader's list.
  - 7. The limits say that a deleted announcement may already have been read, and the product cannot recall it.
- **Data:** the announcement row.
- **API and events:** the announcement posted event.
- **UI:** The composer for admins only.
- **Repo placement:** `packages/core/src/permissions/announce.ts` (new).
- **Dependencies:** PRM-010, PRM-020, PRM-861.
- **Acceptance:**
  - [ ] Only admins can post.
  - [ ] Editing is not offered.
  - [ ] A correction names the original.
  - [ ] The non admin test exists.
  - [ ] The author is shown.
  - [ ] Deletion is recorded.
  - [ ] The recall limit is stated.
- **Test plan:** a permission test, a correction test, a deletion test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no announcement kind.
- **Arabic and RTL:** The composer is Arabic.

### PRM-861 Who an announcement reaches

- **Parent / sub-features:** parent PRM-860
- **What it does:** An announcement reaches every active member and not guests, suspended people, or people who left.
- **Rules and edge cases:**
  - 1. The audience is computed at post time and stored, so the list of recipients is fixed.
  - 2. A member added after the post does not receive it, since it was addressed to the workspace as it was.
  - 3. A guest never receives an announcement, and the composer says so in one line.
  - 4. A suspended person does not receive it, and their list does not show it after a reinstating.
  - 5. A test asserts that a guest receives no announcement.
  - 6. The recipient count is shown to the author before posting, so the reach is known.
  - 7. The limits say that a member who joined yesterday does not see today's older announcement, and the help says where to find past ones.
- **Data:** the recipient set on the post.
- **API and events:** none.
- **UI:** The recipient count before posting.
- **Repo placement:** `packages/core/src/permissions/announce.ts` (new).
- **Dependencies:** PRM-860, PRM-780, PRM-800.
- **Acceptance:**
  - [ ] The audience is stored at post time.
  - [ ] Later members are excluded.
  - [ ] Guests are excluded and the line says so.
  - [ ] Suspended people are excluded.
  - [ ] The guest test exists.
  - [ ] The count is shown before posting.
  - [ ] The later member limit is stated.
- **Test plan:** an audience test, a guest test, a count test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-862 An announcement with a link

- **Parent / sub-features:** parent PRM-860
- **What it does:** A link in an announcement is shown as text and not made clickable, since every member will read it and a wrong link spreads.
- **Rules and edge cases:**
  - 1. The body is plain text, and a link is displayed as written.
  - 2. A person can copy the link text, which is the intended way to follow it.
  - 3. The composer warns when a body contains an address outside the workspace's verified domains, once per post.
  - 4. A test asserts that an announcement body renders a link as text.
  - 5. The warning names the domain, so a typo is visible.
  - 6. The warning does not block, since an outside link is a normal case.
  - 7. The limits say that the product cannot check whether a link is safe, and it does not try.
- **Data:** none.
- **API and events:** none.
- **UI:** The warning in the composer.
- **Repo placement:** `packages/core/src/permissions/announce.ts` (new).
- **Dependencies:** PRM-860, PRM-861, PRM-742.
- **Acceptance:**
  - [ ] Links render as text.
  - [ ] Copying is the way to follow one.
  - [ ] An outside domain warns once.
  - [ ] The render test exists.
  - [ ] The domain is named.
  - [ ] It does not block.
  - [ ] The safety limit is stated.
- **Test plan:** a render test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The body is Arabic and links stay Latin.

### PRM-863 An announcement that everyone must acknowledge

- **Parent / sub-features:** parent PRM-860
- **What it does:** An announcement can ask for an acknowledgement, and the count of acknowledgements is shown without naming who has not answered.
- **Rules and edge cases:**
  - 1. The acknowledgement is a button and is recorded with the person and the time.
  - 2. The author sees a count of acknowledgements out of the recipient count, and no list of who has not answered.
  - 3. An admin can see the list of who has not acknowledged, since an admin may need to follow up.
  - 4. A test asserts that a non admin author sees a count only.
  - 5. The acknowledgement cannot be withdrawn, since it records that the person read the post.
  - 6. A member who acknowledges gets no further notice about that post.
  - 7. The limits say that an acknowledgement proves a button was pressed and not that the post was understood.
- **Data:** the acknowledgement rows.
- **API and events:** the acknowledged event.
- **UI:** The button and the count.
- **Repo placement:** `packages/core/src/permissions/announce.ts` (new).
- **Dependencies:** PRM-860, PRM-861, PRM-040.
- **Acceptance:**
  - [ ] The button records person and time.
  - [ ] The author sees a count.
  - [ ] Admins see the missing list.
  - [ ] The count only test exists.
  - [ ] No withdrawal is offered.
  - [ ] No further notice follows.
  - [ ] The understanding limit is stated.
- **Test plan:** an acknowledgement test, a count test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The button label is Arabic.

### PRM-864 An announcement in a workspace with many members

- **Parent / sub-features:** parent PRM-860
- **What it does:** A large announcement is delivered in batches, and the author sees progress rather than a single send.
- **Rules and edge cases:**
  - 1. Delivery runs in batches and the post shows how many recipients have been reached.
  - 2. A batch that fails is retried twice, and the post records the unreached count after that.
  - 3. The post is visible in the workspace list for everyone as soon as it is posted, and the delivery is about notifications.
  - 4. A test asserts that the post appears in the list before every notification is delivered.
  - 5. The unreached count is shown to the author with one line saying those people will see it in the list.
  - 6. A delivery that fails for more than a tenth of recipients shows a warning, since that points at a delivery problem.
  - 7. The limits say that a notification can be lost on a device that is off, and the list is the reliable surface.
- **Data:** the delivery counts.
- **API and events:** none.
- **UI:** The progress line.
- **Repo placement:** `packages/core/src/permissions/announce.ts` (new).
- **Dependencies:** PRM-860, PRM-861, PRM-614.
- **Acceptance:**
  - [ ] Delivery is batched with progress.
  - [ ] Two retries per batch.
  - [ ] The list shows it at once.
  - [ ] The list first test exists.
  - [ ] The unreached count is shown.
  - [ ] Over a tenth warns.
  - [ ] The lost notice limit is stated.
- **Test plan:** a batch test, a list test, a warning test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The progress line uses Arabic digits.

### PRM-865 An announcement posted by someone who then leaves

- **Parent / sub-features:** parent PRM-860
- **What it does:** A departed author's announcement stays with their name and the time, and it can be deleted by an admin.
- **Rules and edge cases:**
  - 1. The post keeps the author's name as it was at post time.
  - 2. The author's profile link becomes a plain name, since the profile may no longer be reachable.
  - 3. An admin can delete the post, and the deletion is recorded with the admin's name.
  - 4. A test asserts that a departed author's post is still readable.
  - 5. The acknowledgement count stays, so the record of who answered is not lost.
  - 6. The post's recipient set stays as it was, so the count is still meaningful.
  - 7. The limits say that a name on an old post can identify a person who has left, and deletion is the only remedy.
- **Data:** none new.
- **API and events:** none.
- **UI:** The plain name on an old post.
- **Repo placement:** `packages/core/src/permissions/announce.ts` (new).
- **Dependencies:** PRM-860, PRM-781, PRM-863.
- **Acceptance:**
  - [ ] The name stays as posted.
  - [ ] The link becomes plain text.
  - [ ] An admin can delete it.
  - [ ] The readable test exists.
  - [ ] The count stays.
  - [ ] The recipient set stays.
  - [ ] The name limit is stated.
- **Test plan:** a departure test, a deletion test, a count test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The post is Arabic and the name keeps its direction.

### PRM-866 An announcement that people answer

- **Parent / sub-features:** parent PRM-860
- **What it does:** Replies to an announcement go to a linked discussion item, so the announcement itself stays one message.
- **Rules and edge cases:**
  - 1. The post can carry a link to a discussion item, and that item follows its own permissions.
  - 2. A reply on the announcement itself is not offered, since a long thread under an announcement is unreadable.
  - 3. The discussion item is created by the author before posting, and its name defaults to the announcement title.
  - 4. A test asserts that the announcement has no reply field.
  - 5. The discussion item is shared with the same audience as the announcement at post time.
  - 6. A member who cannot read the discussion sees the announcement without the link, and the composer warns about that.
  - 7. The limits say that a person can answer in the discussion and not be seen by everyone, and the product does not copy answers back.
- **Data:** the discussion link on the post.
- **API and events:** none.
- **UI:** The link to the discussion.
- **Repo placement:** `packages/core/src/permissions/announce.ts` (new).
- **Dependencies:** PRM-860, PRM-861, PRM-040.
- **Acceptance:**
  - [ ] The discussion link is optional.
  - [ ] No reply field exists.
  - [ ] The item is created before posting.
  - [ ] The no reply test exists.
  - [ ] The item is shared with the audience.
  - [ ] The link is hidden from non readers.
  - [ ] The partial answer limit is stated.
- **Test plan:** a reply absence test, a share test, a hidden link test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The link text is Arabic and the item name keeps its direction.

### PRM-867 An announcement that contradicts a policy

- **Parent / sub-features:** parent PRM-860
- **What it does:** The product does not treat an announcement as a policy, and the composer says so, since a message cannot change a setting.
- **Rules and edge cases:**
  - 1. The composer carries one line saying an announcement is a message and not a policy.
  - 2. A workspace policy change is a separate screen with its own confirmation and record.
  - 3. An announcement that mentions a policy change links to the policy screen rather than stating a rule.
  - 4. A test asserts that no announcement field changes a policy.
  - 5. The policy screen records the actor and the time, and the announcement does not appear in that record.
  - 6. A person reading only the announcement sees the link and the policy's own text, which is the authoritative one.
  - 7. The limits say that people may act on an announcement as if it were a policy, and the line is the only guard.
- **Data:** none.
- **API and events:** none.
- **UI:** The composer line.
- **Repo placement:** `packages/core/src/permissions/announce.ts` (new).
- **Dependencies:** PRM-860, PRM-100, PRM-420.
- **Acceptance:**
  - [ ] The line appears in the composer.
  - [ ] Policies have their own screen.
  - [ ] The link is preferred to a stated rule.
  - [ ] The no policy change test exists.
  - [ ] The policy record excludes announcements.
  - [ ] The policy text is authoritative.
  - [ ] The misreading limit is stated.
- **Test plan:** a policy test, a link test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-868 An announcement that was posted in the wrong workspace

- **Parent / sub-features:** parent PRM-860
- **What it does:** A post cannot be moved between workspaces, and an admin deletes it in one and posts again in the other, with the record showing both acts.
- **Rules and edge cases:**
  - 1. A move is not offered, since a move would leave the first workspace's readers with a broken post.
  - 2. Deletion in the first workspace and a new post in the second are two acts, each recorded.
  - 3. The new post gets a new recipient set from its own workspace.
  - 4. A test asserts that no move action exists.
  - 5. The person can copy the body from the deleted post in their own history for a short window, and the help says so.
  - 6. The acknowledgement counts do not carry over, since the audiences differ.
  - 7. The limits say that a wrong workspace post is visible to that workspace's members until it is deleted, and the product cannot shorten that.
- **Data:** none.
- **API and events:** none.
- **UI:** The delete action.
- **Repo placement:** `packages/core/src/permissions/announce.ts` (new).
- **Dependencies:** PRM-860, PRM-861, PRM-863.
- **Acceptance:**
  - [ ] No move exists.
  - [ ] Delete and post again are two records.
  - [ ] The new set comes from its workspace.
  - [ ] The no move test exists.
  - [ ] The copy window is documented.
  - [ ] Counts do not carry.
  - [ ] The exposure limit is stated.
- **Test plan:** a move absence test, a record test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The body keeps its direction.

### PRM-869 What an announcement cannot promise

- **Parent / sub-features:** parent PRM-860
- **What it does:** The limits are stated, because an announcement feels like an official notice to everyone.
- **Rules and edge cases:**
  - 1. It cannot reach a guest, a suspended person, or a person who left.
  - 2. It cannot reach a member who joined after it was posted.
  - 3. It cannot prove that a person read it, and an acknowledgement is a button.
  - 4. It cannot change a policy or a setting.
  - 5. It cannot be recalled from a reader who already saw it.
  - 6. It cannot be edited, so a mistake needs a correction post.
  - 7. Nothing here weakens a permission check, and a conflict between a wider reach and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the announcements help.
- **Repo placement:** `packages/core/src/permissions/announce.ts` (new).
- **Dependencies:** PRM-860, PRM-863, PRM-867.
- **Acceptance:**
  - [ ] The audience limit is stated.
  - [ ] The later member limit is stated.
  - [ ] The read proof limit is stated.
  - [ ] The policy limit is stated.
  - [ ] The recall limit is stated.
  - [ ] The no edit limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
