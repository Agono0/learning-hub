# 04.102 State and error detail for inline comment threads, anchor repair, page comments and resolve

Per state and per error detail that deepens PGS-310, PGS-311, PGS-312 and PGS-313. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/notion-inventory-02-blocks.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-310 to 313 give the main rules; anchor limits, split and merge anchors, orphan repair and bulk resolve are not written out.

### PGS-1160 [ ] Thread anchor and limits

- **Parent / sub-features:** deepens PGS-310. Children .1 rules, .2 states, .3 errors.
- **What it does:** A thread anchor stores block id, start and end offsets and the quoted text up to 200 characters, per PGS-310 rule 1.
- **Rules and edge cases:**
  1. A thread anchor stores block id, start and end offsets and the quoted text up to 200 characters, per PGS-310 rule 1.
  2. A quote longer than 200 characters is cut and keeps the offsets.
  3. Overlapping threads layer with the newest on top, per rule 2.
  4. A thread holds at most 200 comments and the 201st is refused with the limit stated, per rule 3.
  5. A comment body over 4000 characters is refused with the count.
  6. An empty or whitespace comment is refused.
  7. Mentions and links are kept as plain text tokens, per rule 4.
  8. The limits are labeled proposals.
- **Data:** none new.
- **API and events:** POST comments on a thread.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-310
- **Acceptance:**
  - [ ] Anchor stored.
  - [ ] 201st refused.
  - [ ] Long body refused.
- **Test plan:** anchor and limit tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1161 [ ] Comment edit, delete and opening

- **Parent / sub-features:** deepens PGS-310. Children .1 rules, .2 states, .3 errors.
- **What it does:** A comment shows author, time in the user locale and an edited mark with the edit time, per PGS-310 rule 5.
- **Rules and edge cases:**
  1. A comment shows author, time in the user locale and an edited mark with the edit time, per PGS-310 rule 5.
  2. Only the author can edit a comment, per rule 6.
  3. An editor with manage rights can delete any comment.
  4. A delete leaves a stub that says deleted, per rule 7.
  5. Deleting the only comment removes the thread and its marker.
  6. Opening a thread scrolls the anchor into view and focuses the reply field, per rule 8.
  7. Opening a thread whose block is in a collapsed section expands it first.
  8. A delete by a person without rights returns a forbidden error and changes nothing.
- **Data:** none new.
- **API and events:** PATCH and DELETE comment.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-310
- **Acceptance:**
  - [ ] Edit by author only.
  - [ ] Stub kept.
  - [ ] Anchor scrolls.
- **Test plan:** edit, delete and open tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1162 [ ] Anchor shifts and splits

- **Parent / sub-features:** deepens PGS-311. Children .1 rules, .2 states, .3 errors.
- **What it does:** An edit before the anchor shifts offsets by the inserted or removed length, per PGS-311 rule 1.
- **Rules and edge cases:**
  1. An edit before the anchor shifts offsets by the inserted or removed length, per PGS-311 rule 1.
  2. An edit inside the range grows or shrinks it, per rule 2.
  3. A full delete of the range makes the thread orphaned.
  4. On split the anchor follows the block holding the larger part of the quote, per rule 3.
  5. On an equal split it follows the first block.
  6. On merge the offsets add the length of the earlier block.
  7. A moved block carries its anchors, per rule 4.
  8. Undo of a delete restores the anchor and the thread state.
- **Data:** none new.
- **API and events:** none; anchor update with the edit.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-311
- **Acceptance:**
  - [ ] Offsets shift.
  - [ ] Split follows larger.
  - [ ] Move keeps anchors.
- **Test plan:** offset shift tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1163 [ ] Orphans and reanchor

- **Parent / sub-features:** deepens PGS-311. Children .1 rules, .2 states, .3 errors.
- **What it does:** An orphan thread shows in a separate section with its quote and a reanchor action, per PGS-311 rule 5.
- **Rules and edge cases:**
  1. An orphan thread shows in a separate section with its quote and a reanchor action, per PGS-311 rule 5.
  2. Reanchor searches the page for the quote and offers the first three matches, per rule 6.
  3. With no match the action says none found and offers manual selection.
  4. An orphan is never auto deleted, per rule 7.
  5. A paste that replaces the quote with the same text keeps the anchor, per rule 8.
  6. A paste with different text orphans the thread.
  7. Choosing a match rewrites the anchor and records who did it.
  8. An orphan count shows in the comments panel header.
- **Data:** none new.
- **API and events:** POST reanchor.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-311
- **Acceptance:**
  - [ ] Orphan listed.
  - [ ] Three matches offered.
  - [ ] Never auto deleted.
- **Test plan:** orphan and reanchor tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1164 [ ] Footer discussion and notifications

- **Parent / sub-features:** deepens PGS-312. Children .1 rules, .2 states, .3 errors.
- **What it does:** The footer discussion is one flat list oldest first with replies one level deep, per PGS-312 rule 1.
- **Rules and edge cases:**
  1. The footer discussion is one flat list oldest first with replies one level deep, per PGS-312 rule 1.
  2. A reply to a reply attaches to the same parent comment.
  3. A new comment notifies the page owner and people who mentioned or replied, once per comment, per rule 2.
  4. A person can mute the page discussion and muted pages notify only for direct mentions, per rule 3.
  5. A mention in a muted page still notifies.
  6. Mute is per person and per page.
  7. The list loads 20 and load more loads 20, per rule 4.
  8. A failed load keeps the loaded comments and shows retry.
- **Data:** none new.
- **API and events:** GET and POST page comments.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-312
- **Acceptance:**
  - [ ] Flat list.
  - [ ] Mute works.
  - [ ] Paging by 20.
- **Test plan:** footer list tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1165 [ ] Counts, visibility, lock and export

- **Parent / sub-features:** deepens PGS-312. Children .1 rules, .2 states, .3 errors.
- **What it does:** The header count caps at 99+, per PGS-312 rule 5.
- **Rules and edge cases:**
  1. The header count caps at 99+, per PGS-312 rule 5.
  2. Page comments are visible to people with comment rights and to no public reader, per rule 6.
  3. A published page never shows comments in the reader.
  4. A lock does not stop comments, but the full lock blocks new comments, per rule 7.
  5. The blocked state shows a lock note in place of the compose box.
  6. Export includes comments only when the option is on, per rule 8.
  7. The export option is off by default.
  8. The count excludes deleted stubs.
- **Data:** none new.
- **API and events:** GET page comments.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-312
- **Acceptance:**
  - [ ] Count caps.
  - [ ] Public cannot see.
  - [ ] Full lock blocks.
- **Test plan:** visibility and lock tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1166 [ ] Resolve, reopen and panel

- **Parent / sub-features:** deepens PGS-313. Children .1 rules, .2 states, .3 errors.
- **What it does:** Any person with comment rights can resolve and the resolver and time are recorded, per PGS-313 rule 1.
- **Rules and edge cases:**
  1. Any person with comment rights can resolve and the resolver and time are recorded, per PGS-313 rule 1.
  2. A resolved thread hides its text marker and moves to the Resolved list, per rule 2.
  3. A new reply reopens a resolved thread, per rule 3.
  4. Reopen is allowed to anyone with comment rights, per rule 4.
  5. The panel filters by open, resolved, mine and mentions, per rule 5.
  6. The filter is remembered per page for the session.
  7. Resolving twice at once keeps the first resolver.
  8. A person without comment rights sees no resolve action.
- **Data:** none new.
- **API and events:** POST resolve and reopen.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-313
- **Acceptance:**
  - [ ] Resolver recorded.
  - [ ] Reply reopens.
  - [ ] Filters remembered.
- **Test plan:** resolve and filter tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1167 [ ] Bulk resolve, retention and log

- **Parent / sub-features:** deepens PGS-313. Children .1 rules, .2 states, .3 errors.
- **What it does:** Bulk resolve is offered only for threads the person authored, per PGS-313 rule 6.
- **Rules and edge cases:**
  1. Bulk resolve is offered only for threads the person authored, per PGS-313 rule 6.
  2. Bulk resolve asks for confirmation naming the count.
  3. A bulk resolve that partly fails reports resolved and failed counts.
  4. Resolved threads are kept for the life of the page and deleted with it, per rule 7.
  5. Restoring a page from trash restores its resolved threads.
  6. Resolve and reopen are logged in the page activity feed, per rule 8.
  7. A log entry names the thread quote start, not the full text.
  8. Arabic quotes keep their direction in the log line.
- **Data:** none new.
- **API and events:** POST bulk resolve.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-313
- **Acceptance:**
  - [ ] Confirm names count.
  - [ ] Partial failure reported.
  - [ ] Logged.
- **Test plan:** bulk and log tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
