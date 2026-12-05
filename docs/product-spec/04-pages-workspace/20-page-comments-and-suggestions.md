# 04.20 Page comments and suggestions

**Status:** reachable - `packages/core/src/comments/anchor.ts` exists and the import graph reaches it; `packages/core/tests/comments-anchor.test.ts` imports it; not driven in a browser.

Discussion attached to a page: comment threads on text, page level comments, suggestion mode, resolve rules, and how comments behave when text changes. Realtime sync is lane 09 and permissions lane 11; this file owns the page surface and the lifecycle rules.

Research: `../research/notion-inventory-04-sharing.md` (comment and share levels), `../research/appflowy-inventory-07-collaboration-sharing.md` (comments), `../research/craft-inventory-01-documents-sharing-dailynotes.md` (comment threads). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The repo has no comments table and no suggestion store. `packages/db/src/schema.ts` has `highlights` (line 278) for reading annotations, which are a different thing and are not reused for page comments.

### PGS-310 [ ] Inline comment threads on text

- **Parent / sub-features:** parent PGS-310. Children .1 anchor, .2 thread, .3 mark.
- **What it does:** A person selects text and starts a thread that stays anchored to that text.
- **Rules and edge cases:**
  1. A thread anchors to a text range stored as block id plus start and end offsets plus the quoted text, up to 200 characters.
  2. The range shows a marker color, and overlapping threads layer with the newest on top.
  3. A thread holds at most 200 comments and the 201st is refused with the limit stated.
  4. A comment has a body limit of 4000 characters and a plain text with mentions and links.
  5. A comment shows the author, the time in the user locale, and an edited mark with the edit time.
  6. Only the author can edit a comment, and an editor with manage rights can delete any comment.
  7. A deleted comment leaves a stub that says deleted, so a thread keeps its shape, unless it was the only one, which removes the thread.
  8. Opening a thread scrolls the anchor into view and focuses the reply field.
- **Data:** `comment_threads(id, page_id, block_id, start_offset, end_offset, quote, resolved_at, created_by)` and `comments(id, thread_id, body, created_by, created_at, edited_at, deleted_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/threads`, `POST /api/threads/[id]/comments`; emits `comment.created`.
- **UI:** a comment marker, a side panel thread, a reply field.
- **Repo placement:** `apps/web/src/components/comments/Thread.tsx` (new), `packages/core/src/comments/anchor.ts` (new).
- **Dependencies:** PGS-011.
- **Acceptance:**
  - [ ] The 201st comment is refused.
  - [ ] A deleted comment leaves a stub.
  - [ ] Overlapping threads layer.
- **Test plan:** anchor storage test; limit test; stub test.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (behavior only); our lifecycle.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Offsets are code point offsets and bidi text is anchored in logical order; the panel sits on the inline end side.

### PGS-311 [ ] Anchor repair after edits

- **Parent / sub-features:** parent PGS-310. Children .1 shift, .2 reanchor, .3 orphan.
- **What it does:** Edits to text move or repair anchors, and an anchor that can no longer be found becomes an orphan.
- **Rules and edge cases:**
  1. An edit before the anchor shifts offsets by the inserted or removed length in the same block.
  2. An edit inside the anchored range shrinks or grows the range, and a full delete of the range makes the thread orphaned.
  3. When a block splits or merges, the anchor follows the block that holds the larger part of the quote.
  4. A moved block carries its anchors with it.
  5. An orphan thread shows in a separate section with its quote and a reanchor action.
  6. A reanchor action searches the page for the quote and offers the first three matches to choose from.
  7. An orphan is never auto deleted and stays until resolved or deleted.
  8. A paste that replaces the quoted text exactly, same text, keeps the anchor.
- **Data:** uses `comment_threads` with `orphaned_at`. New migration, number assigned at implementation.
- **API and events:** `POST /api/threads/[id]/reanchor`; emits `comment.orphaned`.
- **UI:** an orphan section, a reanchor chooser.
- **Repo placement:** `packages/core/src/comments/repair.ts` (new).
- **Dependencies:** PGS-310.
- **Acceptance:**
  - [ ] Deleting the range orphans the thread.
  - [ ] Moves carry anchors.
  - [ ] Reanchor offers three matches.
- **Test plan:** offset shift tests; split and merge tests; reanchor tests.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (behavior only); our lifecycle.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Shift logic uses logical order so Arabic text with embedded Latin keeps anchors.

### PGS-312 [ ] Page level comments

- **Parent / sub-features:** parent PGS-310. Children .1 footer thread, .2 notify, .3 order.
- **What it does:** A page has a general discussion below the content, separate from inline threads.
- **Rules and edge cases:**
  1. The footer discussion is a single flat list ordered oldest first, with a reply to a comment shown one level deep.
  2. A new comment notifies the page owner and any person who mentioned or replied in the page, once per comment.
  3. A person can mute the page discussion, and muted pages notify only for direct mentions.
  4. The footer list loads 20 comments and a load more action loads 20 more.
  5. A comment count shows in the page header and caps display at 99+.
  6. Page comments are visible to anyone with comment rights and to no public reader.
  7. Locking a page does not stop comments unless the lock is the full lock, which blocks new comments too.
  8. Exporting a page does not include comments unless the export dialog option is on.
- **Data:** uses `comment_threads` with null block id. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/comments`; emits `comment.created`.
- **UI:** a footer list, a count badge, a mute action.
- **Repo placement:** `apps/web/src/components/comments/PageDiscussion.tsx` (new).
- **Dependencies:** PGS-310, PGS-054.
- **Acceptance:**
  - [ ] Replies nest one level.
  - [ ] Mute limits notifications.
  - [ ] Public readers see none.
- **Test plan:** pagination test; mute test; visibility test.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (behavior only); our lifecycle.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Reply indent is on the leading side; counts use the digit setting.

### PGS-313 [ ] Resolve and reopen

- **Parent / sub-features:** parent PGS-310. Children .1 resolve, .2 reopen, .3 filter.
- **What it does:** A thread can be resolved to clear the page, and reopened to bring it back.
- **Rules and edge cases:**
  1. Any person with comment rights can resolve; the resolver and time are recorded.
  2. A resolved thread hides its marker in the text and moves to a Resolved list in the panel.
  3. A new reply to a resolved thread reopens it automatically.
  4. Reopen is allowed to anyone with comment rights.
  5. The panel filters by open, resolved, mine and mentions, and the filter choice is remembered per page for the session.
  6. Bulk resolve is offered only for threads the person authored, and asks confirmation with the count.
  7. A resolved thread is kept for the life of the page and is deleted with it.
  8. Resolve and reopen are logged in the page activity feed.
- **Data:** `comment_threads.resolved_at`, `resolved_by`.
- **API and events:** `POST /api/threads/[id]/resolve`, `POST /api/threads/[id]/reopen`; emits `comment.resolved`.
- **UI:** a resolve button, a filter row, a resolved list.
- **Repo placement:** `apps/web/src/components/comments/ResolveBar.tsx` (new).
- **Dependencies:** PGS-310.
- **Acceptance:**
  - [ ] A reply reopens a resolved thread.
  - [ ] Bulk resolve is limited to own threads.
  - [ ] Activity logs both.
- **Test plan:** state machine test; bulk test; activity test.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (behavior only); our lifecycle.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Filter chips order follows the interface direction.

### PGS-314 [ ] Suggestion mode

- **Parent / sub-features:** parent PGS-310. Children .1 propose, .2 accept, .3 reject.
- **What it does:** In suggestion mode edits become proposals that an editor accepts or rejects.
- **Rules and edge cases:**
  1. Suggestion mode is chosen from the mode switch, and a page can have it required for people with comment-only rights.
  2. An insert shows as underlined text and a delete as struck text, with the author color and a hover note.
  3. Each suggestion is one change group with an id; typing in a row extends the same group until a pause of 3 seconds or a caret move.
  4. Accepting applies the change and removes the mark; rejecting reverts it; both record who and when.
  5. Accept all and reject all are offered with the count and confirm before applying.
  6. A suggestion that conflicts with a later accepted change becomes stale and shows a stale badge with a rebase action.
  7. A person cannot accept their own suggestion unless they are the page owner and the setting allows it.
  8. Suggestions never appear in the published page or the public API.
- **Data:** `suggestions(id, page_id, block_id, kind, payload_json, created_by, state, decided_by, decided_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/suggestions/[id]/accept`, `POST /api/suggestions/[id]/reject`; emits `suggestion.decided`.
- **UI:** a mode switch, mark styles, an accept and reject bar.
- **Repo placement:** `apps/web/src/components/comments/SuggestionMode.tsx` (new).
- **Dependencies:** PGS-310, PGS-311.
- **Acceptance:**
  - [ ] A pause of 3 seconds closes a group.
  - [ ] A stale suggestion shows a rebase action.
  - [ ] Suggestions never reach the public render.
- **Test plan:** grouping test with a fake clock; stale test; public render test.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (behavior only); our lifecycle.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Underline and strike marks are not the only cue; a margin icon marks them too; bidi text in suggestions is isolated.

### PGS-315 [ ] Mentions in comments

- **Parent / sub-features:** parent PGS-310. Children .1 pick, .2 notify, .3 access.
- **What it does:** A person can be mentioned in a comment and is told, with a check on whether they can see the page.
- **Rules and edge cases:**
  1. Typing the mention trigger opens a picker of people with access to the page, ranked by recent interaction.
  2. Mentioning a person without access shows a warning with a choice to share the page or to continue, and nothing is shared without a choice.
  3. A mention notifies the person once, even if edited later, unless the mention is removed and re-added.
  4. A mention of a group notifies each member once and states the member count at the time.
  5. The mention renders as the display name, and a removed person renders as the last known name with a muted style.
  6. A mention in a deleted comment cancels its pending notification.
  7. Mentions are limited to 20 per comment.
  8. A person can mute mention notifications from one page.
- **Data:** `comment_mentions(comment_id, user_id, notified_at)`. New migration, number assigned at implementation.
- **API and events:** part of comment create; emits `comment.mention`.
- **UI:** a picker, a no access warning.
- **Repo placement:** `apps/web/src/components/comments/MentionPicker.tsx` (new).
- **Dependencies:** PGS-310.
- **Acceptance:**
  - [ ] No silent share.
  - [ ] An edit does not renotify.
  - [ ] The 21st mention is refused.
- **Test plan:** access warning test; renotify test; limit test.
- **Sources:** `../research/appflowy-inventory-07-collaboration-sharing.md` (behavior only); our lifecycle.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The picker matches Arabic names with letter-form folding; mentions render isolated for bidi.
