# 09.27 Announcements inside a workspace

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (notes, comments and decks; no announcement type), COL-030 (members, groups and invitations), COL-031 (roles and permission matrix), COL-090 (event classes that may notify), COL-039 (collaboration digest), COL-099 (mute scope and inheritance). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A workspace owner who needs to tell everyone one thing has two bad options: a comment nobody is watching, or a notification that reads like every other notification. These entries add announcements as their own content type with their own permission, their own place and a stated limit on how much they may interrupt.

### COL-300 An announcement is its own content type

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-300.1 to COL-300.3
- **What it does:** Adds a short post with a title, a body and an optional expiry that lives in the workspace, not in a page's comment thread.
- **Rules and edge cases:**
  1. An announcement holds a title of up to 120 characters and a body of up to 2,000 characters of plain text.
  2. It belongs to the workspace, not to a page, and it is not a note that can be edited into something else.
  3. It has a state: `draft`, `published`, `expired`, `withdrawn`.
  4. Publishing sets the time and the author; a draft is visible only to its author and to owners.
  5. An announcement has no comment thread; replies go to the workspace's discussion surface, so an announcement is not a second inbox.
  6. The body is plain text with line breaks and no markup, so it renders the same everywhere.
  7. At most 20 published announcements are kept per workspace, and publishing a 21st asks which one to retire (proposal).
  8. A test asserts the length limits, the state set and that no comment thread is created.
- **Data:** `announcements` (id, workspace_id, title, body, state, author, published_at, expires_at); migration: new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/announcements`; events `announcement.published`, `announcement.expired`.
- **UI:** an announcements section on the workspace home (COL-280) and a page listing past ones.
- **Repo placement:** `packages/core/src/announcements/index.ts` (new); `packages/db/src/schema.ts`; handler `apps/web/src/server/handlers/workspaces/[id]/announcements/route.ts` (new); components in `apps/web/src/components/workspace/`.
- **Dependencies:** COL-280, COL-031, COL-030.
- **Acceptance:**
  - [ ] Length limits are enforced.
  - [ ] The four states exist and behave as stated.
  - [ ] No comment thread is created.
  - [ ] The 21st publish asks which to retire.
- **Test plan:** unit tests per limit and state; a test asserting no comment rows; a component test for the section.
- **Sources:** none external; the 20-announcement cap is our proposal.
- **Baseline:** [ ] No announcement type exists; a workspace owner has no way to post one message to everyone.
- **Arabic and RTL:** Titles and bodies take Arabic text with their own direction and alignment; length limits count characters, not bytes, so Arabic text is not penalised twice.

### COL-301 Who may post and who hears about it

- **Parent / sub-features:** parent COL-300, children COL-301.1 to COL-301.2
- **What it does:** Limits posting to owners and members granted the permission, and sends one notification per announcement rather than one per reader action.
- **Rules and edge cases:**
  1. Owners may always post; an editor may post only when the workspace grants the permission (proposal: off by default).
  2. A reader and a guest may never post.
  3. Publishing sends one notification of class announcement to every member who has not muted the workspace (COL-099).
  4. The notification carries the title and the first line, never the whole body.
  5. A member who muted the workspace sees the announcement in the workspace but gets no notification.
  6. Quiet hours delay the notification and do not delay the announcement appearing (COL-092).
  7. A member who joins after publication does not receive a notification for it; they see it in the workspace.
  8. A test asserts one notification per member per announcement and none for a muted member.
- **Data:** workspace setting `announcement_role`; notification rows of class announcement.
- **API and events:** publish path emits `announcement.published`; notification writer consumes it.
- **UI:** post action visible only to those who may post; notification with title and first line.
- **Repo placement:** `packages/core/src/announcements/permissions.ts` (new); notification routing in the existing notification module (COL-090).
- **Dependencies:** COL-300, COL-031, COL-090, COL-099, COL-092.
- **Acceptance:**
  - [ ] An editor cannot post unless granted.
  - [ ] One notification per member per announcement.
  - [ ] A muted member gets no notification but sees the post.
  - [ ] A later joiner gets no notification.
- **Test plan:** role matrix tests; a notification-count test; a mute test.
- **Sources:** none external.
- **Baseline:** [ ] No announcement type or permission exists.
- **Arabic and RTL:** The notification sentence is Arabic-ready; the title keeps its own direction inside it.

### COL-302 Pinning, expiry and the order they appear

- **Parent / sub-features:** parent COL-300, children COL-302.1 to COL-302.2
- **What it does:** States which announcements stay at the top, when they disappear, and what a member sees when they return.
- **Rules and edge cases:**
  1. At most three announcements can be pinned, and pinned ones appear first, newest pinned first (proposal).
  2. An announcement without an expiry stays published until withdrawn.
  3. An announcement with an expiry moves to `expired` at that time on the server, and the home stops showing it.
  4. An expired announcement stays readable in the past list, marked expired.
  5. The home shows at most three unpinned announcements, newest first, with a link to the rest.
  6. A member who has not visited for 30 days sees one line saying how many announcements were published since, not all of them (COL-271).
  7. A test asserts the pin cap and that expiry moves the state on the server, not in the client.
- **Data:** `pinned` boolean and `expires_at` on `announcements`; no new table.
- **API and events:** expiry evaluated by a worker job; event `announcement.expired`.
- **UI:** pinned block on the home; past list with state labels.
- **Repo placement:** `packages/core/src/announcements/order.ts` (new); `apps/worker/src/announcement-expiry.ts` (new).
- **Dependencies:** COL-300, COL-280, COL-271.
- **Acceptance:**
  - [ ] At most three are pinned.
  - [ ] Expiry happens on the server.
  - [ ] An expired announcement stays readable.
  - [ ] A long-absent member sees a count, not a wall.
- **Test plan:** unit tests over ordering; an expiry test with a fixed clock; a component test for the past list.
- **Sources:** none external; the pin cap is our proposal.
- **Baseline:** [ ] No pinning and no expiry exist because no announcement exists.
- **Arabic and RTL:** State labels are Arabic-ready; dates use the learner's calendar setting.

### COL-303 Editing or withdrawing an announcement

- **Parent / sub-features:** parent COL-300, children COL-303.1 to COL-303.2
- **What it does:** Lets an author fix a typo without changing what members were told, and withdraw a post that no longer applies.
- **Rules and edge cases:**
  1. An author may edit a published announcement, and the edit adds an "edited" marker with the time.
  2. An edit never re-sends the notification, so members are not told twice.
  3. An owner other than the author may withdraw but not rewrite another person's words.
  4. A withdrawal keeps the announcement in the past list, marked withdrawn, with its body hidden from members.
  5. Withdrawing inside five minutes of publishing removes it from the past list entirely, because nothing was read yet (proposal).
  6. Every edit and withdrawal is recorded in the activity log with the actor (HIS-029).
  7. A test asserts an edit sends no notification and that withdrawal hides the body.
- **Data:** `edited_at`, `withdrawn_at`, `withdrawn_by`; activity log entries.
- **API and events:** `PATCH` and `DELETE` on the announcement route; events `announcement.edited`, `announcement.withdrawn`.
- **UI:** edited marker; withdraw action with a confirmation.
- **Repo placement:** `packages/core/src/announcements/edit.ts` (new); handler under `apps/web/src/server/handlers/workspaces/[id]/announcements/`.
- **Dependencies:** COL-300, COL-301, HIS-029.
- **Acceptance:**
  - [ ] An edit sends no notification.
  - [ ] An owner cannot rewrite another author's body.
  - [ ] A withdrawal hides the body and keeps the row.
  - [ ] A withdrawal within five minutes removes the row.
- **Test plan:** unit tests per action and role; a notification-absence test; an activity log test.
- **Sources:** none external; the five-minute window is our proposal.
- **Baseline:** [ ] No announcement can be edited or withdrawn today.
- **Arabic and RTL:** The edited marker is one translatable word; the body keeps its own direction.

### COL-304 Announcements in history and export

- **Parent / sub-features:** parent COL-300, children COL-304.1 to COL-304.2
- **What it does:** Keeps the record of what a workspace was told, in history and in an export, including announcements that were later withdrawn.
- **Rules and edge cases:**
  1. The activity log records publish, edit and withdraw with actor and time.
  2. A version history does not exist for announcements, because they are short posts and edits are marked in place.
  3. An export of a workspace includes published and expired announcements in full, and withdrawn ones with their title and a withdrawn marker.
  4. An export includes no draft.
  5. A member's export includes announcements they could read at export time.
  6. Announcements are deleted with the workspace, and the deletion is logged (COL-184).
  7. A test asserts withdrawn titles appear in export and drafts do not.
- **Data:** activity log entries; no new table.
- **API and events:** export route carries the section.
- **UI:** export options list the announcements section with a count.
- **Repo placement:** export module in `apps/web/src/server/handlers/`; `packages/core/src/announcements/export.ts` (new).
- **Dependencies:** COL-300, HIS-029, HIS-051, COL-184.
- **Acceptance:**
  - [ ] Publish, edit and withdraw appear in the activity log.
  - [ ] Withdrawn titles appear in export with a marker.
  - [ ] Drafts never appear in export.
  - [ ] Workspace deletion is logged.
- **Test plan:** unit tests over the export section; an activity log test; a deletion test.
- **Sources:** none external.
- **Baseline:** [ ] Announcements are absent from history and export.
- **Arabic and RTL:** Export section headings are Arabic-ready; titles keep their own direction.

### COL-305 What an announcement never carries

- **Parent / sub-features:** parent COL-300, children COL-305.1 to COL-305.2
- **What it does:** Fixes the limits on interruption: no read receipts, no modal, no sound, no badge of its own, and no way to require acknowledgement.
- **Rules and edge cases:**
  1. There is no per-member read receipt and no seen count, so a member is never pressed to prove they read something.
  2. An announcement never opens as a modal and never takes focus on load.
  3. It produces no sound and no vibration, whatever the notification setting for other classes.
  4. It does not add its own badge count; the app badge counts notifications as usual (COL-094).
  5. There is no acknowledgement action and no way to mark an announcement as required.
  6. An announcement cannot mention a member, so it cannot route as a mention notification (COL-028).
  7. A test asserts no receipt rows are written and that no modal component is mounted for an announcement.
- **Data:** none.
- **API and events:** none.
- **UI:** no receipt, no modal, no acknowledgement control.
- **Repo placement:** component behavior in `apps/web/src/components/workspace/`; no server change.
- **Dependencies:** COL-300, COL-028, COL-094, COL-205.
- **Acceptance:**
  - [ ] No read receipt or seen count exists.
  - [ ] No modal or focus steal occurs.
  - [ ] No sound or vibration is produced.
  - [ ] No acknowledgement action exists.
- **Test plan:** tests asserting no receipt writes; a mount test for the modal; a mention test.
- **Sources:** none external.
- **Baseline:** [ ] The boundary is undecided today because no announcement type exists.
- **Arabic and RTL:** Copy is Arabic-ready; the rule set is direction-neutral.
