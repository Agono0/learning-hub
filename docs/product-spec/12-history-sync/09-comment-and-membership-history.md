# 12.09 Comment and membership history

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (no comment or membership tables exist; the closest stored state is `online_prefs`, `online_inbox` and the `share_channel*` tables), `packages/core/src/collaborative/collaborative-engine.ts` (turn and role schemas, no persistence) and the activity log entry HIS-029. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Comments and membership are the two shared things whose history people actually argue about: who said what, who was removed and when, and whether an edited comment hides what it used to say. HIS-146 draws the line between page history and the activity log; these entries fill in the activity log's own rules.

### HIS-150 Editing and deleting a comment

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-150.1 to HIS-150.3
- **What it does:** States what happens to a comment's earlier text when it is edited or deleted, so an edit cannot quietly rewrite what others already answered.
- **Rules and edge cases:**
  1. Editing a comment keeps the previous text as a revision row with the editor, the time and the text.
  2. The thread shows an "edited" marker with the time of the last edit and, on click, the revision list for readers who can see the comment.
  3. An edit within 60 seconds (proposal) of posting replaces the text without creating a revision, because that window is fixing a typo, not changing what was said.
  4. Deleting a comment leaves a tombstone in the thread with the author and the time, so replies keep their context and nobody answers a message that looks like it never existed.
  5. A tombstone holds no text. The text of a deleted comment is not kept in the revision list, because deletion is the author's decision.
  6. A moderator's delete (COL-087 scope) records the moderator as the actor in the activity log and leaves the same tombstone.
  7. Revision rows are deleted with the comment when the comment is purged from trash.
  8. A comment's revisions are visible to everyone who can see the comment, not only to its author.
  9. Editing a comment does not change its position in the thread or its anchor.
  10. There is no "view original" for a deleted comment and no undelete by a reader.
- **Data:** `comment_revisions` (id, comment_id, text, editor_handle, at); tombstone state on the comment row.
- **API and events:** `PATCH /api/comments/:id`, `DELETE /api/comments/:id`; events `comment.edited`, `comment.deleted`.
- **UI:** edited marker with a revision popover; tombstone row with author and time.
- **Repo placement:** comment routes in `apps/web/src/server/handlers/collaborative/` (new), `packages/db/src/schema.ts` (new tables).
- **Dependencies:** COL-020, COL-024, COL-026, HIS-029.
- **Acceptance:**
  - [ ] An edit after the window creates a revision with the previous text.
  - [ ] An edit inside the window creates none.
  - [ ] A deleted comment shows a tombstone with no text anywhere in the response.
  - [ ] Purging the comment removes its revisions.
- **Test plan:** route tests for both edit windows with a fake clock; a body assertion that a deleted comment's text is absent.
- **Sources:** none external. The 60 second window is a proposal.
- **Baseline:** [~] Comments are stored, and nothing about them is versioned. The tables are `commentThreads`, `commentComments` and `commentMentions` in `packages/db/src/schema.ts`; the route is `apps/web/src/server/handlers/pages/[id]/comments/route.ts`; the core modules are under `packages/core/src/comments/` (`discussion.ts`, `thread-state.ts`, `anchor.ts`, `anchor-remap.ts`, `repair.ts`, `suggestions.ts`, `mention-picker.ts`). What is missing is a version of a comment: `commentComments.editedAt` records that an edit happened and keeps no earlier text, and there is no activity-log entry for it (HIS-029).
- **Arabic and RTL:** The edited marker and revision popover are localized; revision text follows `dir="auto"` per revision so an old version keeps its own direction.

### HIS-151 Resolution, reopen and thread lifecycle events

- **Parent / sub-features:** parent HIS-150, children HIS-151.1 to HIS-151.3
- **What it does:** States which thread lifecycle changes are recorded, so "who closed this" has an answer and a reopen does not erase the closure.
- **Rules and edge cases:**
  1. Resolving a thread writes an activity entry with the actor and time. Reopening writes a second entry and does not delete the first.
  2. A thread's resolved state is current state; its history is the sequence of resolve and reopen entries.
  3. A thread resolved by a member who later lost access keeps their name in the entry.
  4. Auto-resolution by a content change (a block deleted) is recorded as a system entry, distinguishable from a person's action.
  5. Reopening a thread whose block was deleted is refused with a reason, because the thread has no anchor to return to.
  6. A resolve that happens while another member has the thread open appears on their screen without a reload, with the actor named.
  7. Thread creation is recorded once, not once per participant.
  8. A thread moved to another page (when the block moves) records a move entry with both page ids.
  9. Lifecycle entries are not included in a comment's revision list, because they are not text changes.
  10. Deleting a thread records one deletion entry, not one per comment inside it.
- **Data:** `activity_log` rows of kind `thread.created`, `thread.resolved`, `thread.reopened`, `thread.moved`, `thread.deleted`.
- **API and events:** existing resolve and reopen routes; events as above.
- **UI:** thread header shows resolved state and who resolved it, with the entry list on expand.
- **Repo placement:** `apps/web/src/server/handlers/collaborative/`, activity log writer in `packages/core/src/`.
- **Dependencies:** HIS-150, COL-024, HIS-029.
- **Acceptance:**
  - [ ] Resolve then reopen produces two entries in order.
  - [ ] A system auto-resolution is labelled as system.
  - [ ] Reopening a thread with a deleted block is refused with a reason.
  - [ ] Deleting a thread produces one entry.
- **Test plan:** route tests for each lifecycle action; a two-client test for the live resolve.
- **Sources:** none external.
- **Baseline:** [ ] No thread lifecycle exists.
- **Arabic and RTL:** Lifecycle labels are localized verbs in the past tense; actor names follow `dir="auto"`.

### HIS-152 Membership changes in the activity log

- **Parent / sub-features:** parent HIS-150, children HIS-152.1 to HIS-152.3
- **What it does:** States the closed list of membership events that are recorded, and what each entry contains, because membership history is the record people rely on when access is disputed.
- **Rules and edge cases:**
  1. Recorded events: invite sent, invite accepted, invite revoked, member removed, role changed, ownership transferred, guest link created, guest link revoked, member left.
  2. Each entry stores the actor, the target, the previous and new role where relevant, and the time. A role change with no change (same role) writes nothing.
  3. An invite entry stores the invited address or handle as given, and the entry is visible only to members who can manage members.
  4. A member can see entries about themselves (their own role changes and removal) even when they cannot see the full log.
  5. Removing a member writes one entry, not one per shared object they lose access to.
  6. Ownership transfer writes two entries in one action: the previous owner's demotion and the new owner's promotion, linked by the same action id.
  7. A guest link's entry stores the link id, never the token, so the log cannot be used to re-enter.
  8. An expired guest link writes an entry when it expires, not when it is created and again when it is used.
  9. Membership entries are never deleted by a member action, only by workspace deletion or retention (HIS-155).
  10. Nothing in a membership entry includes the member's email beyond what the invite recorded, and never a device or IP.
- **Data:** `activity_log` rows with `kind` from the list, `actor`, `target`, `role_before`, `role_after`, `action_id`.
- **API and events:** member management routes write the entries; read route filters by visibility.
- **UI:** activity log with a membership filter; a member's own row visible on their profile.
- **Repo placement:** `apps/web/src/server/handlers/collaborative/` (members), activity writer in `packages/core/src/`, log view in `apps/web/src/`.
- **Dependencies:** COL-030, COL-031, COL-034, COL-035, HIS-029.
- **Acceptance:**
  - [ ] Each listed event produces exactly one entry.
  - [ ] A no-op role change writes nothing.
  - [ ] A member sees their own removal entry.
  - [ ] A guest link entry contains no token.
- **Test plan:** route tests per event with a fixture workspace; a token-absence assertion.
- **Sources:** none external.
- **Baseline:** [~] The model exists and the history does not. `workspaceMembers` in `packages/db/src/schema.ts` holds the members and their roles; no membership history entry is written when a role changes, and there is no activity writer for one.
- **Arabic and RTL:** Role names are localized; the entry sentence names actor and target with `dir="auto"` around each and keeps the verb order natural in Arabic.

### HIS-153 A member's own activity record

- **Parent / sub-features:** parent HIS-150, children HIS-153.1 to HIS-153.3
- **What it does:** States what a member can see about their own actions, which is the one view that must work even after they lose access.
- **Rules and edge cases:**
  1. A member sees their own entries (comments, edits, resolves, membership changes about them) in a personal list, separate from the workspace log.
  2. The personal list is available after removal from a workspace, because it describes what they did, not what the workspace holds now.
  3. Entries in the personal list never include content the member could not read at the time of the action.
  4. The personal list is local and per account, and is not visible to any workspace owner.
  5. A member cannot edit or delete their personal entries; they can delete the whole personal list in settings, which is stated as irreversible.
  6. The list holds at most 500 entries (proposal), oldest dropped first, with a count of dropped entries kept.
  7. It contains no other member's text beyond what the entry already names (a page title, a role).
  8. An entry about a page that was deleted keeps the page title as text and no link.
  9. The personal list is excluded from exports by default and can be included by choice.
  10. Nothing in this list is used for scoring, ranking or reporting to a workspace owner.
- **Data:** local `my_activity` (id, kind, object_kind, object_id, object_title, at).
- **API and events:** local writer on each action; no route.
- **UI:** settings screen with the list, a search field and the delete-all action.
- **Repo placement:** writer in `packages/core/src/`, local table in `packages/db/src/schema.ts`, view in `apps/web/src/`.
- **Dependencies:** HIS-152, HIS-029, HIS-136 (export classification).
- **Acceptance:**
  - [ ] A removed member still sees their own entries.
  - [ ] No entry contains content the member could not read.
  - [ ] Delete all clears the list and keeps nothing.
  - [ ] The cap prunes at 501 and records the dropped count.
- **Test plan:** unit tests for the writer and the cap; a removal scenario test.
- **Sources:** none external. The 500 entry cap is a proposal.
- **Baseline:** [ ] No personal activity record exists.
- **Arabic and RTL:** Object titles follow `dir="auto"`; times use localized formats and the search field takes Arabic input without direction flipping the row.

### HIS-154 History when a comment or page moves

- **Parent / sub-features:** parent HIS-150, children HIS-154.1 to HIS-154.3
- **What it does:** States what happens to comment history when its anchor moves or its page is merged into another, since a moved thread is where history most easily detaches.
- **Rules and edge cases:**
  1. When a block moves within a page, its comment threads move with it and their entries keep their original timestamps and authors.
  2. When a block moves to another page, its threads move and each thread records a move entry with both page ids (HIS-151).
  3. A member who could read the source page but not the destination loses access to the thread at the move, and the thread is not shown to them afterwards.
  4. Merging one page into another moves threads and records a single merge entry naming both pages and the count of threads moved.
  5. A thread whose block was deleted keeps its history readable from the page's deleted-thread list for the trash retention window.
  6. Moving a thread never rewrites its entries' page id; entries keep the page they were made on, and the thread records its current page.
  7. A revision row keeps its own timestamp, so a moved thread's revisions still sort correctly.
  8. Undo of a block move restores the thread's previous page and records the undo as an entry.
  9. A merge that would duplicate thread ids is refused rather than renumbering threads.
  10. Cross-workspace moves are not supported; a thread cannot move to a page in another workspace.
- **Data:** thread rows gain `page_id` (current) while entries keep `page_id` (original); `thread_moves` (thread_id, from_page, to_page, at, actor).
- **API and events:** move path in the collaborative handlers; events `thread.moved`, `page.merged`.
- **UI:** thread shows "moved from another page" with a link when the reader can open the source.
- **Repo placement:** `apps/web/src/server/handlers/collaborative/`, `packages/core/src/collaborative/` (move logic).
- **Dependencies:** HIS-151, COL-022, HIS-026, COL-024.
- **Acceptance:**
  - [ ] A moved thread keeps entry authors and times.
  - [ ] A reader of the source page only loses the thread at the move.
  - [ ] A merge writes one entry with the thread count.
  - [ ] A duplicate thread id merge is refused.
- **Test plan:** integration tests for move, merge and undo; a permission test across the move.
- **Sources:** none external.
- **Baseline:** [ ] No threads, so no move history exists.
- **Arabic and RTL:** The moved notice is localized and the source page title follows `dir="auto"`; the notice sits under the thread header without changing the entry order.

### HIS-155 Retention for comments and membership records

- **Parent / sub-features:** parent HIS-150, children HIS-155.1 to HIS-155.3
- **What it does:** States how long comment and membership history is kept, and what survives a page deletion, so a workspace has a predictable record.
- **Rules and edge cases:**
  1. Comment revisions are kept as long as the comment, and the comment is kept as long as its thread and the thread as long as its page (plus trash retention).
  2. Membership entries are kept for the life of the workspace and are not shortened by page-level retention.
  3. A workspace owner can set a membership retention window of 12 months or 36 months (proposal); shorter than 12 months is not offered, because an access dispute can span a year.
  4. Shortening membership retention folds entries older than the window into monthly counts, keeping totals per kind.
  5. Deleting a page removes its threads and revisions with it through trash, and restoring the page restores them.
  6. Deleting a workspace removes membership entries after the trash window, and the deletion confirmation names what will be lost.
  7. A member's personal activity list is unaffected by workspace retention (HIS-153).
  8. Retention changes are themselves recorded as membership entries.
  9. A folded month states its counts per kind, and no individual actor is recoverable from the fold.
  10. There is no legal hold and no export-before-delete requirement in this entry; an export is available before deleting a workspace but is not forced.
- **Data:** `workspaces.membership_retention_months`; folded summary rows in `activity_log`.
- **API and events:** workspace settings write; event `workspace.retention-changed`.
- **UI:** workspace settings with the two retention choices and a consequence line; folded rows in the log.
- **Repo placement:** workspace settings route, activity writer, log view.
- **Dependencies:** HIS-152, HIS-147, HIS-001, HIS-005.
- **Acceptance:**
  - [ ] Page deletion and restore round-trip threads and revisions.
  - [ ] A folded month shows counts and no actors.
  - [ ] A retention change writes an entry.
  - [ ] Deleting a workspace removes membership entries after the window and names what is lost.
- **Test plan:** integration tests for delete and restore; a folding test with a fixture log.
- **Sources:** none external. The 12 and 36 month options are proposals.
- **Arabic and RTL:** Retention options are localized phrases, not bare numbers; folded counts use locale digits.
- **Baseline:** [ ] No workspace retention setting exists. There is no comment or membership table to retain.
