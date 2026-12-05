# 09.18 Who owns what in shared content

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`notes` and `noteBullets` have no owner column, `decks` has no owner column, so ownership is implicit today) and COL-030 to COL-035 (members, roles, guests). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Once content is shared, "whose is this" stops being obvious. These entries state ownership for each kind of object, what an owner can do that an editor cannot, and what happens to ownership when a member leaves.

### COL-210 Owner, editor and contributor

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-210.1 to COL-210.3
- **What it does:** Separates ownership of an object from permission to edit it, so a workspace role never silently transfers ownership of a person's page.
- **Rules and edge cases:**
  1. Every shared object has one owner: the member who created it, or the member it was transferred to.
  2. Ownership gives three powers beyond editing: transfer, delete permanently, and change the object's sharing scope.
  3. Editors can change content; contributors can comment and propose; readers can view. None of these change ownership.
  4. A workspace owner is not the owner of every page in the workspace, and the UI never implies otherwise.
  5. An object whose owner leaves the workspace keeps its owner and shows as owned by a former member (COL-154), and a workspace owner can transfer it.
  6. Transfer of an object is one action by its owner or by a workspace owner, recorded in the activity log.
  7. An object with no reachable owner and no workspace owner transfer shows a banner asking an owner to take it, rather than becoming editable by everyone.
  8. Ownership never changes because of an edit, a merge, a restore or a sync.
  9. A duplicated object is owned by the duplicator (COL-142).
  10. A test asserts that editing an object does not change its owner and that an editor cannot transfer it.
- **Data:** `owner_handle` on pages, decks and templates; `object_transfers` (object_kind, object_id, from, to, at, actor).
- **API and events:** transfer route; events `object.transferred`.
- **UI:** owner shown in object details; transfer action for owners.
- **Repo placement:** `packages/db/src/schema.ts` (owner columns), transfer route, details view.
- **Dependencies:** COL-031, COL-154, COL-142, HIS-152.
- **Acceptance:**
  - [ ] Editing does not change the owner.
  - [ ] An editor cannot transfer, proven by a refused request.
  - [ ] An orphaned object shows the banner and is not editable by everyone.
  - [ ] A duplicate is owned by the duplicator.
- **Test plan:** route tests for the permission set; an orphan case test.
- **Sources:** none external.
- **Baseline:** [ ] No owner column exists on notes or decks, so ownership is implicit.
- **Arabic and RTL:** Owner names follow `dir="auto"`; the details rows are label and value pairs with the label at the inline-start.

### COL-211 A member's private layer on a shared page

- **Parent / sub-features:** parent COL-210, children COL-211.1 to COL-211.3
- **What it does:** States that a shared page can carry a member's own notes that nobody else sees, and how that layer behaves.
- **Rules and edge cases:**
  1. A member can attach a private note to a block. It is visible only to them, on every device they use.
  2. Private notes are stored per member and per block, are excluded from page content, from history and from AI context (COL-100).
  3. A private note syncs to the member's other devices but is never included in a payload addressed to the page or to another member.
  4. Deleting the block keeps the private note in an orphaned list, so the member does not lose their thought.
  5. A private note is deleted with the member's account, not with the page.
  6. A workspace owner cannot read a private note, cannot count them and cannot see which blocks have one.
  7. A member leaving a workspace loses their private notes in that workspace after the trash window, and the leave confirmation says so.
  8. A private note has no comments and no mentions; it is a note, not a conversation.
  9. An export includes private notes only when the learner chooses, and never in a shared export.
  10. A test asserts a private note string never appears in any response to another member.
- **Data:** `private_notes` (id, page_id, block_id, member_handle, text, updated_at).
- **API and events:** private note routes scoped to the caller; events `private-note.saved`.
- **UI:** a note control on each block; notes shown in a side panel.
- **Repo placement:** private note module, `packages/db/src/schema.ts`, block menu.
- **Dependencies:** COL-210, COL-100, HIS-143, COL-154.
- **Acceptance:**
  - [ ] A private note is absent from any response to another member, proven by a marker-string test.
  - [ ] An owner cannot count private notes.
  - [ ] A block delete orphans the note without losing it.
  - [ ] Leaving a workspace removes the notes after the window and says so.
- **Test plan:** two-account tests with marker strings; an orphan test; a leave test.
- **Sources:** none external.
- **Baseline:** [ ] No private note layer exists.
- **Arabic and RTL:** Private note text follows the direction of what is typed; the panel opens at the inline-end and the note control is keyboard reachable.

### COL-212 Who owns a comment

- **Parent / sub-features:** parent COL-210, children COL-212.1 to COL-212.3
- **What it does:** States what a comment's author controls, and what a page or workspace owner can do, so moderation and authorship do not collide.
- **Rules and edge cases:**
  1. A comment belongs to its author. The author can edit it within the revision rules and delete it (HIS-150).
  2. A page owner can delete a comment on their page, and the activity log records the owner as the actor and keeps the tombstone.
  3. A page owner cannot edit another member's comment text under any circumstance.
  4. A workspace owner has the same powers as a page owner on pages in the workspace, and nothing more.
  5. An author can delete their own comment after the page is archived only if archiving allowed it; otherwise the page is read-only for everyone (COL-182).
  6. Deleting a member's account leaves their comments with the stored display name and no profile link (HIS-140).
  7. A comment cannot be transferred to another author, ever.
  8. A quoted reply keeps the quoted text even if the original is deleted, and the quote is labelled as quoting a deleted comment.
  9. Comment authorship is never rewritten by a merge or a restore.
  10. A test asserts an owner cannot edit another author's text and can delete it with a tombstone.
- **Data:** no new table beyond comments (HIS-150).
- **API and events:** comment edit and delete paths; owner-delete path.
- **UI:** delete action for owners with a confirmation naming the author.
- **Repo placement:** comment module, thread view.
- **Dependencies:** COL-210, HIS-150, COL-026, COL-182.
- **Acceptance:**
  - [ ] An owner edit of another author's text is refused.
  - [ ] An owner delete leaves a tombstone and an activity entry.
  - [ ] A quoted deleted comment keeps the quote with a label.
  - [ ] Authorship survives a restore.
- **Test plan:** route tests per role; a restore test on authorship.
- **Sources:** none external.
- **Baseline:** [ ] No comment model exists.
- **Arabic and RTL:** The owner-delete confirmation names the author with `dir="auto"`; the quoted deleted comment is one block with a localized label.

### COL-213 Ownership of a workspace's shared assets

- **Parent / sub-features:** parent COL-210, children COL-213.1 to COL-213.3
- **What it does:** States who owns attachments, templates and decks shared into a workspace, since these are the objects people copy and reuse.
- **Rules and edge cases:**
  1. An attachment is owned by the member who uploaded it (COL-110), and its permissions follow the object it hangs on.
  2. A template shared with a workspace is owned by its creator, and the workspace has a licence to use it, not ownership (COL-141).
  3. A deck shared with a workspace is owned by its creator; members' copies are their own (COL-160).
  4. A workspace owner can remove a shared asset from the workspace, which stops new use and keeps existing copies working.
  5. Removing a shared asset does not delete copies other members already made.
  6. An asset whose owner left the workspace stays available; a workspace owner can take ownership with one action, recorded.
  7. An attachment uploaded to a page belongs to the uploader even if the page owner changes.
  8. A test asserts that a workspace owner cannot delete another member's attachment from a page they can read but do not own, without the delete permission on that page.
  9. Ownership of an asset never transfers with a page transfer, and the confirmation for a page transfer says so (COL-183).
  10. Deleting a workspace removes the workspace's licence to use shared assets and leaves the owners' copies intact.
- **Data:** owner columns on attachments, templates and decks; workspace asset list.
- **API and events:** asset removal route; events `asset.removed-from-workspace`.
- **UI:** workspace asset list with owner names and a remove action.
- **Repo placement:** asset module, workspace settings view.
- **Dependencies:** COL-210, COL-110, COL-141, COL-160.
- **Acceptance:**
  - [ ] Removing an asset stops new use and keeps copies.
  - [ ] Taking ownership is recorded in the activity log.
  - [ ] A page transfer does not move asset ownership.
  - [ ] Workspace deletion leaves owners' copies intact.
- **Test plan:** two-account tests for each rule; a deletion test.
- **Sources:** none external.
- **Baseline:** [ ] No ownership columns exist for these objects.
- **Arabic and RTL:** The asset list is a table that mirrors as a list in narrow widths; owner names follow `dir="auto"`.

### COL-214 Ownership when a member is removed

- **Parent / sub-features:** parent COL-210, children COL-214.1 to COL-214.3
- **What it does:** States what happens to a removed member's content, which is the question that decides whether removal is safe to use.
- **Rules and edge cases:**
  1. Content a removed member created stays in the workspace, owned by them, with their stored display name.
  2. Their private notes are removed with their access, after the trash window, and never become visible to anyone else.
  3. Their drafts are removed immediately, because a draft was never shared.
  4. Their comments stay as comments with the stored name, and their tombstones stay.
  5. Their attachments stay on the pages they hang on, owned by a former member.
  6. A workspace owner can transfer ownership of their pages, templates and decks to an active member, one object at a time or by a bulk transfer that names the count.
  7. A bulk transfer is refused above 100 objects (proposal) and asks for a filter instead.
  8. A transfer from a removed member is recorded with both names and the actor, and the former member is not notified.
  9. Nothing a removed member created is deleted automatically, because removal is an access change, not a purge.
  10. A test asserts that removal changes no content row's text and no comment's author.
- **Data:** no new table; ownership columns from COL-210.
- **API and events:** bulk transfer route; events `ownership.bulk-transferred`.
- **UI:** a "content by former members" section in workspace settings with a transfer action.
- **Repo placement:** ownership module, workspace settings view.
- **Dependencies:** COL-210, COL-154, COL-035, HIS-152.
- **Acceptance:**
  - [ ] Removal changes no text and no author, asserted on row hashes.
  - [ ] Private notes and drafts are removed after their windows.
  - [ ] Bulk transfer over the cap is refused with the number.
  - [ ] The former member receives no notification.
- **Test plan:** removal tests with row hashes; a bulk transfer cap test.
- **Sources:** none external. The 100 object cap is a proposal.
- **Baseline:** [ ] No ownership model exists.
- **Arabic and RTL:** Former member names follow `dir="auto"`; the section heading and the transfer action are localized.

### COL-215 Ownership questions the app must answer in place

- **Parent / sub-features:** parent COL-210, children COL-215.1 to COL-215.3
- **What it does:** States the four ownership questions a learner actually asks and where each is answered, so nobody has to open three screens to find out who can delete a page.
- **Rules and edge cases:**
  1. "Who owns this?" is answered in the page details, with the owner's name and role.
  2. "Who can see this?" is answered by the visibility sheet (COL-152), reachable from the page header.
  3. "What happens if I delete this?" is answered in the delete confirmation, naming what is removed and what stays.
  4. "What did I bring here?" is answered by the member's personal activity list (HIS-153).
  5. Each answer is one click from the object, and no answer requires the settings screen.
  6. The answers agree with each other: the owner named in details is the owner the delete confirmation assumes, and a test asserts this for a fixture object.
  7. An answer never states a permission the learner does not have, and never implies they can do something the request would refuse.
  8. Where an answer depends on another member (a page owned by someone else), the answer names them rather than saying "an owner".
  9. The four answers are available in both locales and do not depend on a tooltip.
  10. A test walks each question from a page and asserts the answer text names the right fact.
- **Data:** no new table.
- **API and events:** read paths only.
- **UI:** details panel, visibility sheet, delete confirmation, personal activity list.
- **Repo placement:** `apps/web/src/` views.
- **Dependencies:** COL-210, COL-152, HIS-153, COL-184.
- **Acceptance:**
  - [ ] Each question is answerable in one click from a page.
  - [ ] Owner names agree across the four surfaces in a test.
  - [ ] No answer claims a permission the request would refuse.
  - [ ] Both locales answer all four.
- **Test plan:** UI walkthrough tests per question; a cross-surface agreement test.
- **Sources:** none external.
- **Baseline:** [ ] No ownership model exists, so none of the four is answerable.
- **Arabic and RTL:** Answers are full sentences in Arabic rather than templates with inserted English fragments; names inside them follow `dir="auto"`.
