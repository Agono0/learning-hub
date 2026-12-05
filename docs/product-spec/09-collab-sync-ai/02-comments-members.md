# 09.02 Comments, mentions, notifications, members

**Status:** reachable - `apps/web/app/comments/page.tsx` exists and the import graph reaches it; `packages/core/tests/approvals.test.ts` imports it; not driven in a browser.

Baseline checked at commit 37105ab: `packages/core/src/notification-center/index.ts` (channels, categories `reviews`, `focus`, `curriculum`, `system`, prefs and delivery decisions), `apps/web/src/server/handlers/notifications/{log,prefs}`, `packages/core/src/tasks/mentions.ts` (task mentions only), `packages/core/src/share-channels/` (invite tokens) and `packages/db/src/schema.ts`. There are no comment tables, no comment handler and no collaboration notification category.

### COL-020 Comments and threads

- **Parent / sub-features:** parent COL-000, children COL-020.1 to COL-020.5
- **What it does:** Lets a reader comment on a text range, a block, a page or a database row, reply in a thread, resolve it and reopen it. Threads appear in a margin and a side panel, and jump to their anchor.
- **Rules and edge cases:**
  1. A comment attaches to exactly one anchor kind: text range, block, page or database row. A comment cannot attach to two.
  2. A thread has a first comment and any number of replies in order. Deleting the first comment keeps the thread and shows a "deleted comment" stub when replies exist.
  3. Editing a comment is allowed for its author within 24 hours (proposal) and leaves an "edited" marker with the edit time. After the window the edit action is hidden.
  4. Resolution is per thread, with the resolver and time recorded. Reopening restores the thread to the open list and keeps its replies.
  5. A resolved thread stays visible on the anchor as a small marker, so history is not lost.
  6. Threads are included in sync and backup, and excluded from published read-only pages and exports unless the exporter opts in (COL-051).
  7. A thread on a block that is deleted keeps its comments and shows "block deleted" with the quoted text captured at anchor time.
  8. The panel lists open threads first, then resolved, each group by newest activity.
  9. Comments have no rich embeds in the first version: text, mentions, links, inline code and emoji only.
  10. A page with more than 200 open threads (proposal) warns and offers filtering, but never hides threads.
- **Data:** `comment_threads(id, page_id, anchor_kind, anchor_json, anchor_quote, resolved_at, resolved_by, created_by, created_at)`, `comments(id, thread_id, author_id, body_runs_json, created_at, edited_at, deleted_at)`, migration 044. Indexes on `(page_id, resolved_at)` and `(thread_id, created_at)`.
- **API and events:** `GET/POST /api/comments/threads`, `POST /api/comments/threads/:id/reply`, `PATCH /api/comments/:id`, `POST /api/comments/threads/:id/resolve`, `POST /api/comments/threads/:id/reopen`; events `comment.created`, `comment.replied`, `comment.resolved`, `comment.reopened`.
- **UI:** margin indicators, side panel with thread cards, composer, resolve and reopen controls, jump to anchor.
- **Repo placement:** core `packages/core/src/comments/index.ts` (new), handlers `apps/web/src/server/handlers/comments/` (new), repos `packages/db/src/repos/comments.ts` (new), UI `apps/web/src/components/comments/` (new), tests `packages/core/tests/comments.test.ts` (new).
- **Dependencies:** COL-022, BLK-029, PGS-021, COL-021.
- **Acceptance:**
  - [ ] A thread keeps its anchor through edits and shows "text removed" when the range is deleted.
  - [ ] Deleting the first comment keeps replies with a stub.
  - [ ] Comments survive backup and restore (HIS-050) and are absent from a published page.
  - [ ] Edit window closes at 24 hours and the action disappears.
- **Test plan:** unit tests for thread state transitions; handler tests for each route; Playwright test for create, reply, resolve and jump; round-trip test through backup.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (inline comments and replies described), `../research/notion-inventory-04-sharing.md` (comments described).
- **Baseline:** [ ] No comment tables or handlers exist.
- **Arabic and RTL:** Comment bodies store direction per paragraph. A mixed Arabic and English comment renders each run in its own direction, and the panel mirrors under RTL with the anchor line on the inline-start side.

### COL-021 Collaboration notification events

- **Parent / sub-features:** parent COL-020, children COL-021.1 to COL-021.3
- **What it does:** Adds collaboration to the existing notification center: mention, reply, resolution, access granted, access removed, assignment and review request, each with per-event channel settings.
- **Rules and edge cases:**
  1. A new category `collab` joins the existing `reviews`, `focus`, `curriculum` and `system` in `NOTIFICATION_CATEGORIES`, with the same pref shape.
  2. In-app delivery is always on for collaboration events and cannot be disabled; push and email are opt-in per event type.
  3. A mention of a user without page access creates no notification and no access grant. The composer warns the author before sending.
  4. Resolving a thread notifies the thread starter once, and reopening notifies the resolver once.
  5. Muting a page suppresses every collaboration channel for that page, including in-app entries, and the mute is listed in page settings.
  6. Muting a thread suppresses replies for that thread only.
  7. Email digests combine collaboration events per hour (proposal) and never send one email per comment.
  8. A notification about a deleted comment or thread is dropped at delivery time rather than opening a dead link.
  9. Delivery respects the existing `evaluateDelivery` decisions and quiet hours from `notification-center`, so a mention at night waits for the morning digest.
- **Data:** extends `user_settings.notification_prefs` JSON with a `collab` block; notification rows use the existing append-only log table.
- **API and events:** `GET/PUT /api/notifications/prefs` (extended schema), `GET /api/notifications/log?category=collab`; events as in COL-020.
- **UI:** settings section for collaboration events, bell entries with deep links, mute controls in page and thread menus.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (extend), handlers under `apps/web/src/server/handlers/notifications/`, UI `apps/web/src/components/notifications/`.
- **Dependencies:** COL-020, COL-028, existing notification center.
- **Acceptance:**
  - [ ] `collab` category exists with per-event channel prefs and defaults of in-app only.
  - [ ] A mention without access creates no notification.
  - [ ] Muting a page suppresses in-app entries too.
  - [ ] Notifications for deleted comments are dropped at delivery.
- **Test plan:** unit test of the pref schema and defaults; handler test for the extended prefs; delivery test for quiet hours; manual bell check.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (notification bell and mentions described).
- **Baseline:** [~] Notification center, channels, prefs and delivery decisions exist. No collaboration category, no comment events.
- **Arabic and RTL:** Notification text is translated with the interface locale. Deep links keep the page's own direction, and actor names use `dir="auto"`.

### COL-022 Comment anchors

- **Parent / sub-features:** parent COL-020, children COL-022.1 to COL-022.3
- **What it does:** Keeps a comment attached to the right text while the page changes: range tracking, block identity, row identity and what happens when the anchor disappears.
- **Rules and edge cases:**
  1. A text range anchor stores block id, start offset, end offset and a quote of at most 200 characters (proposal) as it was when created.
  2. After an edit, the range is remapped by the block's range tracker. If the remapped text no longer contains the quote at the mapped position, the anchor searches the block for the quote and moves if found exactly once.
  3. If the quote appears more than once, the anchor stays at the mapped position and marks itself "ambiguous" in the panel.
  4. If the block is deleted, the anchor becomes "orphaned" and shows the stored quote and a link to the page history entry where the block was removed (HIS-020).
  5. A block anchor stores the block id only, and survives any text change inside the block.
  6. A row anchor stores the table id and the row's natural key, not its autoincrement id, so it survives a merge that remaps ids (HIS-030).
  7. A page anchor never orphans and always renders at the page top in the panel.
  8. Anchors are recomputed on page load, not on every keystroke, and a remap pass over 1,000 anchors must finish under 50 ms (proposal).
  9. Moving a block to another page keeps the anchor valid through the block id and marks the thread "moved from another page".
- **Data:** `anchor_json` shape `{kind, blockId?, start?, end?, quote?, tableId?, rowKey?}` plus `anchor_state` in `comment_threads` (`valid`, `ambiguous`, `orphaned`, `moved`), migration 044.
- **API and events:** recomputation is client-side; `POST /api/comments/threads/:id/reanchor` for manual reattachment.
- **UI:** ambiguous and orphaned badges, reattach picker, quoted text preview.
- **Repo placement:** `packages/core/src/comments/anchors.ts` (new), range tracker reuse from BLK-029, tests `packages/core/tests/comment-anchors.test.ts` (new).
- **Dependencies:** BLK-029, BLK-030, COL-020.
- **Acceptance:**
  - [ ] An edit above a range keeps the thread on the same words.
  - [ ] Deleting the block marks the thread orphaned with the quote shown.
  - [ ] A row anchor survives an id remap after merge.
  - [ ] Ambiguous quote marks the thread and keeps position.
- **Test plan:** unit tests per anchor kind with edit scripts; remap performance test at 1,000 anchors; integration test through a sync merge that remaps ids.
- **Sources:** `../research/notion-inventory-04-sharing.md` (inline comments described; anchor mechanics not documented).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Offsets are logical string indices, so Arabic combining marks do not shift anchors. Quotes store the original direction and render with `dir="auto"`.

### COL-023 Comment composer

- **Parent / sub-features:** parent COL-020, children COL-023.1 to COL-023.2
- **What it does:** The box where a comment is written: mentions, links, code, emoji, drafts and keyboard behavior.
- **Rules and edge cases:**
  1. The composer opens with the anchor quoted above the input, truncated at 200 characters with a "show more" toggle.
  2. Enter sends, Shift+Enter inserts a newline, and Escape closes with a draft saved per thread and per page.
  3. A draft survives reload for 7 days (proposal) and is cleared on send or explicit discard.
  4. Mention autocomplete opens on `@`, searches members of the page's workspace only, and inserts a mention token that renders as a name.
  5. A mention of a user without access shows a warning before send: "Nour cannot see this page. Mention anyway?" Sending does not grant access.
  6. Links are pasted as URLs and rendered as links; pasting a link to another page of this workspace renders the page title and keeps the URL.
  7. Inline code uses single backticks and renders monospace without executing anything.
  8. Emoji insertion uses the system picker or a shortcode list, never a remote image set.
  9. The composer enforces a 10,000 character limit (proposal) and shows a remaining count in the last 500 characters.
  10. Submitting offline queues the comment and shows "will post when connected", with the queued state visible in the panel.
  11. A failed send keeps the text in the composer and shows the error with a retry.
- **Data:** drafts in IndexedDB `comment_drafts` keyed by `(pageId, threadId|new)`; no SQLite table.
- **API and events:** uses COL-020 routes; `comment.queued` local event for the offline case.
- **UI:** composer with anchor quote, mention popover, counter, send and discard.
- **Repo placement:** `apps/web/src/components/comments/Composer.tsx` (new), mention search reuse from `packages/core/src/tasks/mentions.ts` patterns, draft store `apps/web/src/lib/comment-drafts.ts` (new).
- **Dependencies:** COL-020, COL-028.
- **Acceptance:**
  - [ ] Enter sends and Shift+Enter adds a line.
  - [ ] Draft survives reload and clears after send.
  - [ ] Mention of a user without access warns and does not grant access.
  - [ ] Offline submit queues and shows the queued state.
- **Test plan:** unit tests for draft store and limit; Playwright tests for keyboard behavior and mentions; manual offline test.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (inline comment composer described at the claim level).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** The input follows the page's direction with `dir="auto"` per paragraph. Mention tokens keep the member name's direction, and the counter uses locale numerals.

### COL-024 Resolve, reopen and thread lifecycle

- **Parent / sub-features:** parent COL-020, children COL-024.1 to COL-024.2
- **What it does:** Defines the thread lifecycle precisely, so "resolved" means one thing everywhere: in the panel, the margin, the digest and the notification.
- **Rules and edge cases:**
  1. States are `open`, `resolved`, `reopened` (a resolved thread with new activity). There is no "archived" state.
  2. Replying to a resolved thread reopens it automatically, records who reopened it and notifies the resolver.
  3. Resolving requires write access to the page. A reader can reply but cannot resolve.
  4. Bulk resolve is allowed from the panel for threads the user started or is mentioned in, and it is one undo step (HIS-011).
  5. A resolved thread counts in the page's open-thread badge as zero and appears under resolved with its resolver and time.
  6. Deleting a page moves its threads to the page's trash entry (HIS-001) and restores them with the page.
  7. A thread cannot be resolved while it has a queued unsent reply from the same user, to avoid resolving around a pending message.
  8. The digest (COL-039) reports resolved counts separately from open counts.
- **Data:** `resolved_at`, `resolved_by`, `reopened_at`, `reopened_by` on `comment_threads`, migration 044.
- **API and events:** resolve and reopen routes from COL-020; events `comment.resolved`, `comment.reopened`.
- **UI:** resolve button, reopen on reply, bulk selection, badges.
- **Repo placement:** `packages/core/src/comments/lifecycle.ts` (new), tests in `packages/core/tests/comments.test.ts`.
- **Dependencies:** COL-020, COL-021.
- **Acceptance:**
  - [ ] Reply to a resolved thread reopens it and notifies the resolver.
  - [ ] A reader cannot resolve.
  - [ ] Bulk resolve is one undo step.
  - [ ] Deleting and restoring a page carries its threads.
- **Test plan:** unit tests for transitions; handler tests for permission; Playwright test for bulk resolve and undo.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** State labels are translated. Times use the interface locale's date format (area 13).

### COL-025 Comment permissions and visibility

- **Parent / sub-features:** parent COL-020, children COL-025.1 to COL-025.2
- **What it does:** Says who can read, write, resolve and delete comments, and keeps comments out of places where they would leak.
- **Rules and edge cases:**
  1. Reading comments requires read access to the page. Writing requires comment access, which is granted to readers by default and can be turned off per page.
  2. Resolving requires write access. Deleting any comment requires write access or authorship within the edit window.
  3. Comments are never included in a published page, a public share link or an export unless the exporter explicitly includes them (COL-051).
  4. A user removed from the page loses comment access immediately, and their past comments stay with the author name preserved.
  5. A guest with comment-only access sees comments and can reply but cannot see page history (HIS-021).
  6. Comment bodies are covered by the same encryption as page bodies in cloud sync, and never travel in plaintext to a provider.
  7. A comment containing a mention of someone outside the workspace keeps the mention text but not a live link.
  8. Search over comments respects page permissions, so a search result never names a page the user cannot open.
- **Data:** `comment_threads.allow_reader_comments` (boolean) per page in page settings, default true; permission checks in core.
- **API and events:** permission failures return `403 comment_forbidden`; no event on denial.
- **UI:** comment access toggle in page settings, hidden composer with an explanation for denied users.
- **Repo placement:** `packages/core/src/comments/permissions.ts` (new), checks in handlers, settings row in page settings.
- **Dependencies:** COL-020, PGS-021, PRM area rules in 11.
- **Acceptance:**
  - [ ] Reader with comments disabled sees threads but no composer, with an explanation.
  - [ ] Published page contains no comments even when threads are open.
  - [ ] Search never returns a comment on a page the user cannot read.
- **Test plan:** handler permission tests per role; export test asserting absence; search test with a restricted page.
- **Sources:** `../research/notion-inventory-04-sharing.md` (comment permissions described at the claim level).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** No direction-specific behavior beyond translated labels.

### COL-026 Comment edit, delete and moderation

- **Parent / sub-features:** parent COL-020, children COL-026.1 to COL-026.2
- **What it does:** Covers edits, deletions, tombstones and the moderator tools a shared workspace needs when a comment is abusive or wrong.
- **Rules and edge cases:**
  1. An author edits within 24 hours (proposal). The edit history of a comment is kept for moderators as up to 5 previous versions (proposal) and is never shown to readers.
  2. An author deletes any time. A deleted comment with replies becomes a stub with "comment deleted by author" and the time.
  3. A workspace admin can hide a comment, which removes it from readers but keeps it for moderators with a "hidden" label. Hiding is reversible.
  4. Hiding requires a reason from a fixed list: spam, abuse, off-topic, personal data. The reason is visible to moderators only.
  5. Deleting a thread removes all its comments from readers and keeps them in the trash for 30 days with the page (HIS-004).
  6. A hidden or deleted comment cannot be quoted or mentioned again, and an existing quote shows the stub.
  7. Moderation actions are written to the activity log with actor, target and reason code (HIS-029).
  8. Reporting a comment sends a notice to page admins only, with no email to the author.
- **Data:** `comments.hidden_at`, `hidden_by`, `hide_reason`, `previous_versions_json`; `comment_reports(id, comment_id, reporter_id, reason, created_at)`, migration 045.
- **API and events:** `POST /api/comments/:id/hide`, `POST /api/comments/:id/report`; events `comment.hidden`, `comment.reported`.
- **UI:** edit window state, delete with stub, moderator menu, report dialog.
- **Repo placement:** `packages/core/src/comments/moderation.ts` (new), handlers under `apps/web/src/server/handlers/comments/`.
- **Dependencies:** COL-020, COL-025, HIS-029.
- **Acceptance:**
  - [ ] Edit window closes and history is capped at 5 versions.
  - [ ] Hidden comment is invisible to readers and labelled for moderators.
  - [ ] Hide requires a reason code and appears in the activity log.
  - [ ] Reporting notifies admins only.
- **Test plan:** unit tests for window and version cap; handler tests for hide and report; Playwright check of the stub.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Reason labels are translated. Stub text is translated and keeps the author's name direction.

### COL-027 Comment reactions

- **Parent / sub-features:** parent COL-020, children COL-027.1
- **What it does:** Adds one-tap reactions to comments and thread starters, with a small fixed set, so agreement does not need a reply.
- **Rules and edge cases:**
  1. The set is fixed: like, love, question, plus one custom workspace emoji set of at most 10 (proposal). No free text reactions.
  2. One reaction per user per comment per emoji, toggling on and off.
  3. Reaction counts aggregate per emoji and show the first 3 reactors' names on hover.
  4. Reacting to a deleted or hidden comment is not possible, and existing reactions disappear with it.
  5. Reactions are synced with the comment and merge as a set per emoji per user.
  6. Reacting does not notify the comment author unless the reaction is the question emoji (proposal), which sends an in-app notice.
  7. Reactions are excluded from the digest and from email.
- **Data:** `comment_reactions(comment_id, user_id, emoji, created_at)` with a unique key on the triple, migration 045.
- **API and events:** `POST /api/comments/:id/reactions` with `{emoji, action}`; events `comment.reaction`.
- **UI:** reaction row under a comment, picker with the fixed set, hover names.
- **Repo placement:** `packages/core/src/comments/reactions.ts` (new), UI `apps/web/src/components/comments/Reactions.tsx` (new).
- **Dependencies:** COL-020, COL-021.
- **Acceptance:**
  - [ ] Toggling twice returns the count to its original value.
  - [ ] Reactions on hidden comments are not returned by the API.
  - [ ] Reaction merge produces no duplicates after a three-device sync.
- **Test plan:** unit test of the set merge; handler test; Playwright toggle test.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Emoji are direction-neutral. Names in hover text use `dir="auto"`.

### COL-028 Mentions and notification routing

- **Parent / sub-features:** parent COL-021, children COL-028.1 to COL-028.2
- **What it does:** Turns an `@name` in a comment, a page body or a task note into a link to a person and a routed notification, with rules for who can be mentioned and what happens when they cannot see the page.
- **Rules and edge cases:**
  1. Mention tokens store the user id, not the display name, so a rename does not break the mention.
  2. Autocomplete searches members of the page's workspace plus guests on the page, capped at 10 results, ranked by recent collaboration then name.
  3. Mentioning a user without access is allowed as text but not as a live link, and the composer warns first (COL-023 rule 5).
  4. `@everyone` is not supported. `@admins` is supported in comments and notifies page admins once per thread (proposal).
  5. A self-mention creates no notification.
  6. Mentions in a page body notify on publish of the edit, not per keystroke, and at most once per user per page per hour (proposal).
  7. The existing task mention extractor (`tasks/mentions.ts`) is reused for validation and escaping so `@` inside code spans or URLs is not a mention.
  8. A mention of a deactivated member renders as plain text with the old name and creates no notification.
- **Data:** mention tokens are inline nodes in `body_runs_json` with `{type:'mention', userId}`; no new table.
- **API and events:** mention resolution happens client-side; notifications use COL-021.
- **UI:** mention chip with avatar, autocomplete popover, warning dialog.
- **Repo placement:** `packages/core/src/comments/mentions.ts` (new) building on `packages/core/src/tasks/mentions.ts`, UI in the composer and editor.
- **Dependencies:** COL-021, COL-023, existing mentions module.
- **Acceptance:**
  - [ ] Renaming a user keeps mentions working.
  - [ ] `@` inside code spans and URLs is not a mention.
  - [ ] Self-mention creates no notification.
  - [ ] `@admins` notifies admins once per thread.
- **Test plan:** unit tests for parsing and escaping reuse; handler test for notification counts; Playwright autocomplete test.
- **Sources:** repo `packages/core/src/tasks/mentions.ts` for existing parsing behavior.
- **Baseline:** [~] Mention parsing exists for task notes. No comment or page-body mentions.
- **Arabic and RTL:** Mention chips keep the name's direction and are atomic in bidi layout, so a Latin name inside an Arabic sentence does not reorder the sentence.

### COL-029 Comment inbox and filters

- **Parent / sub-features:** parent COL-020, children COL-029.1 to COL-029.2
- **What it does:** One place to see comments that need the user: mentions, replies to my threads, threads I started, and threads on pages I watch.
- **Rules and edge cases:**
  1. Filters: mentions, my threads, replies, assigned to me, resolved, all. Each filter shows a count.
  2. The inbox lists threads, not individual comments, with the newest comment preview and the page name.
  3. Opening an entry deep links to the anchor and marks it read; read state is per user and synced.
  4. Unread counts appear on the bell and on the sidebar entry, and are capped at 99+.
  5. The inbox is paginated at 50 entries per page with a "load more" action, and never loads everything at once.
  6. A thread on a page the user lost access to is removed from the inbox at next load.
  7. Watching a page is a per-user setting that adds its new threads to the inbox without needing a mention.
  8. Clearing the inbox marks everything read and does not delete anything.
- **Data:** `comment_inbox_state(user_id, thread_id, read_at, watching_page_id)` or a JSON column in user settings; decision recorded in the entry implementation notes, migration 045.
- **API and events:** `GET /api/comments/inbox?filter=`, `POST /api/comments/inbox/read`.
- **UI:** inbox page with filter tabs, entry rows, empty states per filter.
- **Repo placement:** page `apps/web/app/comments/page.tsx` (new), handler `apps/web/src/server/handlers/comments/inbox/route.ts` (new).
- **Dependencies:** COL-020, COL-021, COL-028.
- **Acceptance:**
  - [ ] Each filter returns the right threads and a correct count.
  - [ ] Deep link lands on the anchor and marks read.
  - [ ] Access loss removes the thread at next load.
  - [ ] Pagination caps at 50 per page.
- **Test plan:** handler tests per filter; Playwright deep-link test; manual access-loss test.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Filter labels are translated, counts use locale numerals, and the list mirrors under RTL.

### COL-030 Members, groups and invitations

- **Parent / sub-features:** parent COL-000, children COL-030.1 to COL-030.4
- **What it does:** Adds people to a workspace or a page: invite by link or by address, group them, give them roles and show their profile.
- **Rules and edge cases:**
  1. Invitations are by link or by address. A link invite has an expiry (default 7 days), a use cap (default 10, proposal) and a role chosen at creation.
  2. Invite tokens are stored hashed, as shared-material channel invites already are, and the plaintext token exists only in the link.
  3. An invitation can be revoked before use, and revocation invalidates the link immediately.
  4. A person can hold different roles on different pages, and the workspace role is the default for new pages.
  5. Groups are named sets of members used for permissions and mentions. A member can be in many groups.
  6. An invite by address sends one email and creates a pending row; it does not create an account.
  7. Accepting an invite on a device that already has an account links the identity and does not create a second account.
  8. An expired or used-up link shows a specific page with the reason and a way to request a new invite.
  9. Only owners and admins can invite. A member can request an invite and an admin approves it.
  10. Every invitation, acceptance, revocation and role change is written to the activity log (HIS-029).
- **Data:** `workspace_members(id, workspace_id, user_id, role, joined_at, invited_by)`, `invitations(id, workspace_id, token_hash, role, expires_at, max_uses, uses, revoked_at, created_by)`, `groups(id, workspace_id, name)`, `group_members(group_id, user_id)`, migration 046.
- **API and events:** `POST /api/members/invite`, `POST /api/members/invite/accept`, `DELETE /api/members/invitations/:id`, `PATCH /api/members/:id`; events `member.joined`, `member.removed`, `invite.created`, `invite.revoked`.
- **UI:** members page with roles, invite dialog, groups list, pending invitations.
- **Repo placement:** core `packages/core/src/members/index.ts` (new), handlers `apps/web/src/server/handlers/members/` (new), UI `apps/web/app/members/page.tsx` (new).
- **Dependencies:** COL-031, COL-034, COL-035, identity keys.
- **Acceptance:**
  - [ ] Link invite expires at 7 days and stops at its use cap.
  - [ ] Tokens are stored hashed and never returned by an API.
  - [ ] Revoked link fails immediately with the specific page.
  - [ ] Every change appears in the activity log.
- **Test plan:** handler tests for expiry, cap and revocation; unit test of token hashing; manual accept flow on two devices.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (invite members and groups described), `../research/notion-inventory-04-sharing.md` (workspace roles described).
- **Baseline:** [~] Guilds exist in `packages/core/src/guilds` for social groups, and share channels have hashed invite tokens. No workspace members, roles or invitations.
- **Arabic and RTL:** Group names and member names use `dir="auto"`. The members table mirrors under RTL with logical columns.

### COL-031 Roles and permission matrix

- **Parent / sub-features:** parent COL-030, children COL-031.1 to COL-031.2
- **What it does:** Fixes the roles and exactly what each can do, as a matrix that code and tests share, so no screen invents its own rule.
- **Rules and edge cases:**
  1. Roles are `owner`, `admin`, `member`, `guest`, `reader`. Owner is unique per workspace and transferable only with confirmation.
  2. Capabilities are named: `page.read`, `page.write`, `page.comment`, `page.share`, `page.delete`, `member.invite`, `member.remove`, `role.change`, `workspace.settings`, `billing.manage` (last one exists only if a paid plan is ever added, and is `[unverified]`).
  3. The matrix: owner has all; admin has all except ownership transfer and billing; member has page read, write, comment and share; guest has read and comment on invited pages only; reader has read only.
  4. A page can narrow a role but never widen it. A member with page share disabled cannot share that page.
  5. Capability checks live in one core function used by handlers, the MCP server and the CLI, so the three surfaces cannot disagree.
  6. Removing a member revokes capabilities immediately, and any open session is downgraded at its next check (COL-004 rule 2).
  7. Changing a role writes the old and new role to the activity log.
  8. A workspace cannot have zero owners: the last owner cannot be removed or demoted without transferring ownership first.
- **Data:** role and capability constants in `packages/core/src/members/roles.ts` (new); no table beyond `workspace_members.role`.
- **API and events:** `PATCH /api/members/:id` with role; event `role.changed`.
- **UI:** role picker with a capability summary per role, disabled actions with reasons.
- **Repo placement:** `packages/core/src/members/roles.ts` (new), used by handlers, `apps/mcp/src/tools/` and `apps/cli/src/commands/`.
- **Dependencies:** COL-030, COL-032, PRM area rules in 11.
- **Acceptance:**
  - [ ] A table test asserts every capability for every role and fails on a mismatch.
  - [ ] The same core check is called by handler, MCP and CLI paths.
  - [ ] The last owner cannot be removed or demoted.
  - [ ] Role change is in the activity log with both roles.
- **Test plan:** table-driven unit test; handler tests per role; CLI and MCP tests calling the same check.
- **Sources:** `../research/notion-inventory-04-sharing.md` (workspace roles described, matrix not published in full).
- **Baseline:** [ ] No roles or capability matrix. `packages/core/src/permissions/index.ts` is an OS capability catalog, not an ACL.
- **Arabic and RTL:** Role names are translated. The capability summary table mirrors under RTL.

### COL-032 Guest access

- **Parent / sub-features:** parent COL-030, children COL-032.1
- **What it does:** Lets someone outside the workspace see or comment on one page or one subtree, without a workspace membership.
- **Rules and edge cases:**
  1. A guest grant names a page or a subtree, a role (reader or guest), and an expiry (default 30 days, proposal).
  2. Guests see only granted pages. The sidebar shows a "shared with you" section, never the workspace tree.
  3. A guest cannot see member lists, other pages, workspace settings or the activity log.
  4. A guest mention notifies the guest through their own channel, and the mention chip shows "guest" beside the name.
  5. Revoking a guest grant removes access at the next request and closes their open session within 30 s.
  6. Guest comments count toward the page's thread counts and are subject to the same moderation rules (COL-026).
  7. Guest access is off for a page whose parent workspace disables external sharing, and the toggle states why.
  8. Expiry sends one reminder 3 days before and none after.
- **Data:** `guest_grants(id, page_id, subtree, grantee_email_or_user, role, expires_at, created_by, revoked_at)`, migration 046.
- **API and events:** `POST /api/members/guests`, `DELETE /api/members/guests/:id`; events `guest.granted`, `guest.revoked`.
- **UI:** guest section on page sharing, expiry picker, guest badge in mentions and comments.
- **Repo placement:** `packages/core/src/members/guests.ts` (new), sharing UI in `apps/web/src/components/share/`.
- **Dependencies:** COL-030, COL-031, COL-025.
- **Acceptance:**
  - [ ] Guest sees only granted pages, with no workspace tree.
  - [ ] Revocation closes the session within 30 s.
  - [ ] Expiry reminder sends once, 3 days before.
  - [ ] Disabled external sharing blocks the toggle with a reason.
- **Test plan:** handler tests for scope; Playwright guest view; fake-clock test for reminders.
- **Sources:** `../research/notion-inventory-04-sharing.md` (guest access described at the claim level).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Guest labels translated. Email direction follows the recipient locale, not the sender's.

### COL-033 Member directory and profiles

- **Parent / sub-features:** parent COL-030, children COL-033.1
- **What it does:** A list of people in the workspace with the fields each person chose to share, plus presence and contact actions.
- **Rules and edge cases:**
  1. Fields: display name (required), avatar, short bio (200 characters, proposal), time zone, pronouns (free text, optional), and links (optional).
  2. Every field except display name is opt-in per field, and the default is hidden.
  3. Time zone is shown so a collaborator knows when someone is likely awake, and it is never inferred from location without the user setting it.
  4. The directory search matches name, group and role, and never searches bios unless the user opts in.
  5. Profile edits take effect immediately and are not versioned.
  6. A deactivated member stays in the directory marked inactive, with mentions rendering as plain text.
  7. The directory shows at most 50 members per page with pagination.
- **Data:** `member_profiles(user_id, workspace_id, bio, timezone, pronouns, links_json, visible_fields_json)`, migration 046.
- **API and events:** `GET /api/members`, `PATCH /api/members/me/profile`.
- **UI:** directory page with search, profile drawer, edit form.
- **Repo placement:** page `apps/web/app/members/directory/page.tsx` (new), handler under `apps/web/src/server/handlers/members/`.
- **Dependencies:** COL-030, COL-031.
- **Acceptance:**
  - [ ] Hidden fields are absent from the API response, not blanked in the UI only.
  - [ ] Search matches name, group and role only by default.
  - [ ] Deactivated member shows as inactive with plain text mentions.
- **Test plan:** handler test for field visibility; unit test of search scope; Playwright profile edit.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Names, bios and pronouns use `dir="auto"`. Time zone labels are localized by the interface locale.

### COL-034 Invite link security

- **Parent / sub-features:** parent COL-030, children COL-034.1
- **What it does:** Defines how invite links are made, stored, checked, throttled and revoked, since a link is the weakest door into a workspace.
- **Rules and edge cases:**
  1. A token is 32 random bytes, base64url encoded, generated on the server, and shown once to the inviter.
  2. Only a SHA-256 hash of the token is stored. Lookup hashes the presented token and compares in constant time.
  3. Tokens are scoped to one workspace, one role and one expiry, and carry no user identity.
  4. Redemption is rate limited: 10 attempts per IP per minute and 100 per hour (proposal), then a 15 minute block with a clear message.
  5. A redeemed token increments its use count atomically; concurrent redemptions cannot exceed the cap.
  6. A revoked or expired token returns the same generic failure page, so an attacker cannot tell which.
  7. Links are never logged in full, and server logs record only the first 6 characters and the hash prefix.
  8. An invite link opened while signed in as a member of the workspace shows "you are already a member" and does not consume a use.
  9. Rotating a workspace key on member removal (COL-035) does not invalidate unused invites, and the entry states that plainly rather than implying it does.
- **Data:** `invitations.token_hash`, `uses`, `max_uses`, `expires_at`; attempt counters in memory or a small table, decision noted in implementation.
- **API and events:** redemption route `POST /api/members/invite/accept`; event `invite.redeemed`.
- **UI:** invite dialog with copy-once token, expiry and use cap, failure page with generic text.
- **Repo placement:** `packages/core/src/members/invites.ts` (new), handler under `apps/web/src/server/handlers/members/`.
- **Dependencies:** COL-030, identity keys.
- **Acceptance:**
  - [ ] Stored value is a hash and the plaintext token never appears in an API response after creation.
  - [ ] Concurrent redemptions stop exactly at the cap.
  - [ ] Rate limit blocks after 10 attempts per minute with a clear message.
  - [ ] Revoked and expired tokens produce the same page.
- **Test plan:** unit tests for hashing and comparison; concurrency test for the cap; handler test for rate limit; log grep test.
- **Sources:** repo `packages/core/src/share-channels/host-policy.ts` for the existing hashed invite pattern.
- **Baseline:** [~] Share channels already hash invite tokens. No workspace invitations.
- **Arabic and RTL:** Failure page is translated and uses logical layout. The token itself is always Latin and left to right.

### COL-035 Removing a member and rotating keys

- **Parent / sub-features:** parent COL-030, children COL-035.1
- **What it does:** Removes a person from a workspace or a page and makes sure the data they can no longer read is not still readable through a cached key or a device.
- **Rules and edge cases:**
  1. Removal revokes capabilities immediately and closes sessions within 30 s.
  2. Removing a member rotates the workspace content key for the affected scope, so future content cannot be read with the old key.
  3. Content the removed member already downloaded or decrypted stays readable by them. The UI states this before removal, in one sentence, without softening it.
  4. Rotation is per scope: removing someone from one page rotates that page's key only, and workspace removal rotates the workspace key.
  5. The removed member's authored comments and history entries stay, with the author name kept and marked "former member".
  6. Pending invites created by the removed member stay valid unless an admin revokes them, and the removal dialog lists their count.
  7. A device of the removed member that reconnects is refused with `403` and does not receive the new key.
  8. Rotation is recorded in the activity log with scope and time, and the key version appears in sync status (HIS-033).
- **Data:** `key_versions(scope, version, rotated_at, rotated_by)` (new), migration 047; key material follows `crypto-sync.ts` and `identity-crypto.ts`.
- **API and events:** `DELETE /api/members/:id` with scope; events `member.removed`, `key.rotated`.
- **UI:** removal dialog with the download caveat and pending invite count, key version in sync status.
- **Repo placement:** `packages/core/src/members/removal.ts` (new), key rotation in `packages/core/src/crypto-sync.ts` (extend, verify at implementation), handler under `apps/web/src/server/handlers/members/`.
- **Dependencies:** COL-030, COL-034, HIS-032, area 27 encryption rules.
- **Acceptance:**
  - [ ] Removal closes sessions within 30 s.
  - [ ] Rotation happens per scope and the version increments.
  - [ ] A removed device is refused and receives no new key.
  - [ ] The dialog states the already-downloaded caveat.
- **Test plan:** integration test with two devices, one removed; unit test of scope selection; activity log assertion.
- **Sources:** `../research/anytype-inventory-04-sync-encryption-api.md` (encryption ideas only, unverified), repo `crypto-sync.ts`.
- **Baseline:** [~] `crypto-sync.ts` and `identity-crypto.ts` exist. No member removal, no key rotation.
- **Arabic and RTL:** The caveat sentence is translated with the same force, not shortened. Dialogs mirror under RTL.

### COL-036 Assignments and review requests

- **Parent / sub-features:** parent COL-020, children COL-036.1
- **What it does:** Lets a comment or a block be assigned to a person as a review request, with a due date and a status, so "please check this" is tracked instead of lost in a thread.
- **Rules and edge cases:**
  1. An assignment names one assignee, one target (comment, block or page), an optional due date and a state: `requested`, `accepted`, `done`, `declined`.
  2. Only the assignee can accept, decline or complete. The assigner can cancel.
  3. Declining requires a reason from a short list (not mine, no time, wrong person) and notifies the assigner.
  4. A due date in the past marks the request overdue and shows it in the inbox filter (COL-029).
  5. Completing a review request linked to a comment resolves that thread only if the assignee chooses to; the two are not coupled automatically.
  6. Assignment notifications follow COL-021 channel settings, with in-app always on.
  7. A page with more than 50 open review requests shows a summary banner rather than 50 badges.
  8. Removing the assignee from the page cancels the request and notifies the assigner.
- **Data:** `review_requests(id, target_kind, target_id, page_id, assignee_id, assigner_id, due_at, state, decline_reason, created_at, updated_at)`, migration 048.
- **API and events:** `POST /api/reviews`, `PATCH /api/reviews/:id`; events `review.requested`, `review.answered`.
- **UI:** assign menu on comments and blocks, inbox filter, badge on blocks, due date picker.
- **Repo placement:** core `packages/core/src/collaboration/reviews.ts` (new), handler `apps/web/src/server/handlers/reviews/route.ts` (new).
- **Dependencies:** COL-020, COL-021, COL-029.
- **Acceptance:**
  - [ ] Only the assignee can answer a request.
  - [ ] Declining requires a reason and notifies the assigner.
  - [ ] Overdue requests appear in the inbox filter.
  - [ ] Removing the assignee cancels the request.
- **Test plan:** handler tests per transition; fake-clock test for overdue; Playwright assign and answer flow.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** States and reasons are translated. Due dates use the interface locale's calendar and numerals.

### COL-037 Suggesting mode

- **Parent / sub-features:** parent COL-010, children COL-037.1 to COL-037.2
- **What it does:** Lets a reviewer propose edits that the page author accepts or rejects one by one, without the reviewer writing directly.
- **Rules and edge cases:**
  1. A suggestion is an insert, delete or replace over a text range, or a property change on a row. It carries the proposer, the base version and a status.
  2. Suggestions render inline with accept and reject controls for anyone with write access, and as read-only highlights for readers.
  3. Accepting applies the change as one operation and one undo step; rejecting keeps the original and marks the suggestion rejected.
  4. A suggestion whose base range no longer exists becomes "stale" and cannot be accepted until it is re-anchored or rejected.
  5. Suggestions are not part of page text, so export, print and publish exclude them unless the exporter includes pending changes.
  6. A suggestion over a block another user is editing waits for that edit to settle before applying, with a visible "waiting" state.
  7. A user with write access can turn on suggesting mode for themselves, and the composer shows the mode clearly.
  8. A page with pending suggestions shows a count in the header and blocks publishing only if the owner requires review (COL-038).
- **Data:** `suggestions(id, page_id, base_version, kind, range_json, proposed_json, proposer_id, status, created_at, resolved_at, resolved_by)`, migration 048.
- **API and events:** `POST /api/suggestions`, `POST /api/suggestions/:id/accept`, `POST /api/suggestions/:id/reject`; events `suggestion.created`, `suggestion.resolved`.
- **UI:** inline suggestion marks, accept and reject buttons, pending count, mode toggle.
- **Repo placement:** `packages/core/src/collaborative/suggestions.ts` (new), UI in the editor and a suggestions panel.
- **Dependencies:** COL-010, HIS-020, COL-038.
- **Acceptance:**
  - [ ] Accept applies one operation and one undo step.
  - [ ] A stale suggestion cannot be accepted.
  - [ ] Publish excludes pending suggestions unless review is required.
  - [ ] Waiting state appears when the target block is being edited.
- **Test plan:** unit tests per suggestion kind; Playwright accept and reject flow; export test asserting exclusion.
- **Sources:** `../research/notion-inventory-04-sharing.md` (suggesting described at the claim level).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Suggestion marks use logical start and end offsets, so they mirror correctly in RTL text. Inline accept and reject controls sit on the inline-end side.

### COL-038 Review and approval workflow

- **Parent / sub-features:** parent COL-037, children COL-038.1
- **What it does:** Adds a simple approval gate: a page can require one or more reviewers to approve a version before it is published or before a shared material update goes out.
- **Rules and edge cases:**
  1. A review rule names the page or subtree, the number of approvals required, the reviewers (people or a group) and whether self approval counts (default no).
  2. Approvals bind to a page version hash. Any edit after approval invalidates approvals and the page shows "changed since approval".
  3. Approvers see a diff of the changes since the last approved version (HIS-021) before approving.
  4. Rejection requires a comment and notifies the author; the review stays open.
  5. A page with an open review shows a banner to editors and blocks publish only, never editing.
  6. Approvals are recorded with reviewer, version hash and time, and appear in the activity log.
  7. A reviewer who loses write access is removed from the required count, and the rule recomputes with a notice to the owner.
  8. The rule applies to shared material updates: an update to a published channel item (area 15) requires the same approvals when the channel sets it.
- **Data:** `review_rules(id, page_id, required_approvals, reviewer_ids_json, self_approval, created_by)`, `review_approvals(rule_id, page_id, version_hash, reviewer_id, decision, comment, created_at)`, migration 049.
- **API and events:** `POST /api/reviews/rules`, `POST /api/reviews/approvals`; events `review.approved`, `review.rejected`, `review.invalidated`.
- **UI:** review banner, diff view, approve and reject with comment, approval history.
- **Repo placement:** `packages/core/src/collaboration/approvals.ts` (new), UI `apps/web/src/components/reviews/`.
- **Dependencies:** COL-037, HIS-021, COL-051.
- **Acceptance:**
  - [ ] An edit after approval invalidates it and shows the banner.
  - [ ] Self approval does not count when the rule forbids it.
  - [ ] Rejection requires a comment.
  - [ ] Removing a reviewer recomputes the rule and notifies the owner.
- **Test plan:** unit tests for invalidation and counting; handler tests for permissions; Playwright approve flow with a diff.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Diff view uses logical offsets and mirrors. Approval history times use locale format.

### COL-039 Collaboration digest

- **Parent / sub-features:** parent COL-021, children COL-039.1
- **What it does:** Sends one periodic summary of collaboration activity per person instead of a stream of pings: mentions, replies, review requests, resolutions and access changes.
- **Rules and edge cases:**
  1. The digest runs hourly and daily, and the user chooses one or both; default daily at the user's local 8am (proposal).
  2. The digest is sent only when there is at least one event; an empty digest is never sent.
  3. Each section is capped at 5 items with a "see all" link, and the total email stays under 100 lines.
  4. Resolved and declined items are summarized in one line each, not listed individually.
  5. Digest events are marked delivered and do not repeat in the next digest.
  6. Quiet hours shift delivery to the end of the quiet window, never dropping it.
  7. A user with email disabled still gets the in-app digest entry, which is a single notification row per period.
  8. The digest never includes page content beyond a 140 character preview (proposal), and never includes a comment from a page the recipient lost access to.
- **Data:** `digest_runs(user_id, period_start, period_end, event_count, sent_at)` (new) plus reuse of the notification log, migration 049.
- **API and events:** scheduled job in `apps/worker` (new cron), event `digest.sent`.
- **UI:** settings rows for frequency, in-app digest entry.
- **Repo placement:** `apps/worker/src/digest.ts` (new), core grouping `packages/core/src/notification-center/digest.ts` (new).
- **Dependencies:** COL-021, COL-029, area 13 notification rules.
- **Acceptance:**
  - [ ] No digest is sent for an empty period.
  - [ ] Delivered events do not repeat.
  - [ ] Quiet hours delay rather than drop.
  - [ ] Preview text is capped and access is rechecked at send time.
- **Test plan:** unit test of grouping and caps; fake-clock job test; manual email render check in Arabic and English.
- **Sources:** none external.
- **Baseline:** [ ] Not built. `notification-center` has delivery decisions but no digest job.
- **Arabic and RTL:** The digest email is sent in the recipient's locale, right to left for Arabic, with page titles using `dir="auto"` so English titles do not break the layout.
