# 09.28 The workspace discussion surface

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (comments belong to a note; no workspace-level thread table), COL-020 (comments and threads), COL-022 (comment anchors), COL-090 (event classes that may notify), COL-099 (mute scope and inheritance), HIS-029 (activity log). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Comments live on pages. A group that needs to talk about the group itself, a schedule change, who brings what, has nowhere to do it except a page that then becomes half chat. These entries add one discussion surface per workspace, with threads, a stated audience and its own rules against becoming a chat app.

### COL-310 A discussion surface belongs to the workspace

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-310.1 to COL-310.3
- **What it does:** Gives each workspace one place for threads that are about the workspace rather than about a page.
- **Rules and edge cases:**
  1. A thread has a title of up to 120 characters and a body of up to 4,000 characters, in plain text with line breaks.
  2. A thread belongs to the workspace and has no anchor to a page or a block, unlike a comment.
  3. The surface shows open threads newest first, with closed threads behind a filter.
  4. A thread has states `open` and `closed`, and only its author or an owner closes it.
  5. A workspace has at most 500 open threads, and creating the 501st asks the owner to close some (proposal).
  6. The surface is a list of threads, not a live chat: there is no typing indicator and no presence list.
  7. A thread with no reply for 30 days is marked dormant, which is information and not a state change.
  8. A test asserts the length limits, the two states and the open-thread cap.
- **Data:** `discussions` (id, workspace_id, title, body, author, state, created_at, last_reply_at); migration: new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/discussions`; event `discussion.opened`.
- **UI:** a discussion tab on the workspace home (COL-280) with the thread list and a composer.
- **Repo placement:** `packages/core/src/discussions/index.ts` (new); `packages/db/src/schema.ts`; handler `apps/web/src/server/handlers/workspaces/[id]/discussions/route.ts` (new); components in `apps/web/src/components/workspace/`.
- **Dependencies:** COL-280, COL-020, COL-030.
- **Acceptance:**
  - [ ] A thread has no page anchor.
  - [ ] Only the author or an owner closes a thread.
  - [ ] The open-thread cap is enforced with a stated message.
  - [ ] No typing indicator or presence appears.
- **Test plan:** unit tests per limit and state; a test asserting no anchor column; a cap test.
- **Sources:** none external; the 500-thread cap and 30-day dormancy are our proposals.
- **Baseline:** [ ] No workspace-level discussion exists; comments are anchored to a note.
- **Arabic and RTL:** Titles and bodies take Arabic text with their own direction; character limits count characters, not bytes.

### COL-311 Replies inside a thread

- **Parent / sub-features:** parent COL-310, children COL-311.1 to COL-311.2
- **What it does:** Keeps replies flat inside a thread, with a quote for the message being answered and no nesting beyond one level.
- **Rules and edge cases:**
  1. A reply holds up to 2,000 characters and may quote one earlier reply in the same thread.
  2. A quote stores the quoted text at reply time, so a later edit to the original does not change the quote.
  3. Replies are flat and ordered by time; there is no reply-to-a-reply tree.
  4. A reply can mention a member, and a mention routes as a mention notification (COL-028).
  5. Editing a reply marks it edited with the time and sends no notification.
  6. Deleting a reply leaves a removed line if others quoted it, and removes it otherwise.
  7. A thread with more than 200 replies pages by cursor, and the thread's own row shows the reply count (HIS-060).
  8. A test asserts the quote is frozen at reply time and that nesting is impossible.
- **Data:** `discussion_replies` (id, discussion_id, body, author, quoted_reply_id, quoted_text, created_at, edited_at); migration: new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/discussions/:threadId/replies`; events `discussion.replied`, `discussion.mention`.
- **UI:** thread view with a reply composer and a quote chip.
- **Repo placement:** `packages/core/src/discussions/replies.ts` (new); handler under `apps/web/src/server/handlers/workspaces/[id]/discussions/`.
- **Dependencies:** COL-310, COL-028, COL-026, HIS-060.
- **Acceptance:**
  - [ ] A quote keeps the text from reply time.
  - [ ] Replies are flat with no nesting.
  - [ ] An edit sends no notification.
  - [ ] A deleted quoted reply leaves a removed line.
- **Test plan:** unit tests per rule; a quote-freeze test; a paging test.
- **Sources:** none external.
- **Baseline:** [ ] No workspace-level thread or reply exists; comments are anchored to a note.
- **Arabic and RTL:** Quoted text keeps its own direction inside the reply; the quote chip mirrors in RTL.

### COL-312 Who reads and who posts

- **Parent / sub-features:** parent COL-310, children COL-312.1 to COL-312.2
- **What it does:** States the audience of a discussion: every member of the workspace, and guests only when the workspace allows it.
- **Rules and edge cases:**
  1. Every member can read every thread; there are no private threads in this surface.
  2. Posting requires the comment permission, so a reader who cannot comment cannot open a thread (COL-025).
  3. A guest sees threads only when the workspace setting allows guest discussion, which is off by default (proposal).
  4. A member removed from the workspace loses access on the next read, and their past replies keep their name (HIS-294).
  5. A thread cannot be addressed to a subset of members; the workspace is the audience.
  6. A member who blocked another member still sees their thread titles and can open the thread, because blocking hides messages in DMs, not workspace discussion (COL-252).
  7. A test asserts the guest default and that a reader without comment permission cannot post.
- **Data:** workspace setting `guest_discussion`; no new table.
- **API and events:** the read and write paths check membership and permission.
- **UI:** composer hidden for those who cannot post, with one sentence stating why.
- **Repo placement:** `packages/core/src/discussions/permissions.ts` (new).
- **Dependencies:** COL-310, COL-025, COL-032, HIS-294.
- **Acceptance:**
  - [ ] There are no private threads.
  - [ ] A reader without comment permission cannot post.
  - [ ] Guests see threads only when allowed.
  - [ ] A removed member loses access on the next read.
- **Test plan:** role matrix tests; a guest-default test; a removal test.
- **Sources:** none external.
- **Baseline:** [ ] No discussion surface exists, so no audience rule is stated.
- **Arabic and RTL:** The cannot-post sentence is Arabic-ready; names keep their own direction.

### COL-313 Discussion and the digest

- **Parent / sub-features:** parent COL-310, children COL-313.1 to COL-313.2
- **What it does:** Decides how discussion reaches a member: digest by default, notification for a mention or a direct reply, nothing else.
- **Rules and edge cases:**
  1. A new thread sends no push; it appears in the collaboration digest (COL-039).
  2. A reply to a member's own thread or a mention of them sends one notification.
  3. A member who muted the workspace gets neither digest entry nor notification, and still sees the thread (COL-099).
  4. Quiet hours delay notifications and do not delay digest entries (COL-092).
  5. A thread closed by its author sends no notification to anyone.
  6. A member can follow a thread to get replies without being mentioned, and following is per member per thread.
  7. The digest entry for a thread carries the title and the reply count, never the body.
  8. A test asserts no push for a new thread and one notification for a mention.
- **Data:** `discussion_follows` (thread_id, member_id); no change to notification tables.
- **API and events:** existing notification classes; event `discussion.followed`.
- **UI:** follow control in the thread header; digest entry with title and count.
- **Repo placement:** `packages/core/src/discussions/notify.ts` (new); notification routing in the existing module.
- **Dependencies:** COL-310, COL-311, COL-039, COL-099, COL-092.
- **Acceptance:**
  - [ ] A new thread sends no push.
  - [ ] A mention sends one notification.
  - [ ] A muted member gets neither.
  - [ ] The digest carries no body text.
- **Test plan:** notification-count tests; a mute test; a follow test.
- **Sources:** none external.
- **Baseline:** [ ] No discussion surface exists, so no routing is defined.
- **Arabic and RTL:** Digest and notification sentences are Arabic-ready with the title keeping its own direction.

### COL-314 Discussion in history and export

- **Parent / sub-features:** parent COL-310, children COL-314.1 to COL-314.2
- **What it does:** Keeps a record of threads in the activity log and in a workspace export, including closed and removed threads.
- **Rules and edge cases:**
  1. The activity log records a thread opened, closed, reopened and a reply removed, with actor and time.
  2. An export includes threads with their replies, quoted text and authors, in time order.
  3. A removed reply appears in an owner's export as a removed line and is absent from a member's export (COL-254).
  4. An export states the thread count and the reply count per thread.
  5. Discussion content is deleted with the workspace, and the deletion is logged (COL-184).
  6. A thread cannot be versioned, because it is a conversation rather than a document.
  7. A test asserts removed replies appear only in an owner's export.
- **Data:** activity log entries; no new table.
- **API and events:** export route carries the section.
- **UI:** export options list the discussion section with counts.
- **Repo placement:** `packages/core/src/discussions/export.ts` (new); export module in `apps/web/src/server/handlers/`.
- **Dependencies:** COL-310, COL-311, HIS-029, HIS-051, COL-254.
- **Acceptance:**
  - [ ] The activity log records open, close and reopen.
  - [ ] An export carries threads with counts.
  - [ ] A removed reply appears only in an owner's export.
  - [ ] Workspace deletion is logged.
- **Test plan:** unit tests per log entry; an export test per role; a deletion test.
- **Sources:** none external.
- **Baseline:** [ ] Discussion is absent from the activity log and from export.
- **Arabic and RTL:** Export headings are Arabic-ready; bodies keep their own direction.

### COL-315 Discussion is not chat

- **Parent / sub-features:** parent COL-310, children COL-315.1 to COL-315.2
- **What it does:** Fixes the limits that keep this surface useful: no live chat, no read receipts, no per-thread unread badge, and no attachments.
- **Rules and edge cases:**
  1. There is no live typing, no presence and no message delivery state.
  2. There are no read receipts and no seen counts, per member or in total.
  3. A thread does not carry its own unread badge; the digest and the mention notification are the only prompts.
  4. Replies carry no attachments; a member shares a file by linking to the page that holds it (COL-117).
  5. There is no edit history for a reply beyond the edited marker; the text before the edit is not kept.
  6. There is no direct message inside a workspace; personal messages use the existing channels.
  7. A test asserts no receipt rows, no attachment rows and no unread badge for a thread.
- **Data:** none.
- **API and events:** the write path rejects attachments.
- **UI:** no receipt, no badge, no attachment control in the composer.
- **Repo placement:** `packages/core/src/discussions/index.ts`; composer component in `apps/web/src/components/workspace/`.
- **Dependencies:** COL-310, COL-311, COL-117, COL-205.
- **Acceptance:**
  - [ ] No receipts or seen counts exist.
  - [ ] No per-thread unread badge exists.
  - [ ] Attachments are refused.
  - [ ] No prior text is kept on edit.
- **Test plan:** negative tests per rule; a composer test; a badge test.
- **Sources:** none external.
- **Baseline:** [ ] The boundary is undecided today because no discussion surface exists.
- **Arabic and RTL:** Copy is Arabic-ready; the rules are direction-neutral.
