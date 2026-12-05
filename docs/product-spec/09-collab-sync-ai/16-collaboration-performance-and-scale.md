# 09.16 Performance and scale in shared surfaces

**Status:** reachable - `packages/core/src/share-channels/bounded-body.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-bounded-body.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `apps/worker/src/validation.ts` (`ROOM_MAX_PARTICIPANTS = 50`, `WS_MAX_MESSAGE_CHARS = 4096`), `packages/core/src/share-channels/bounded-body.ts` (`MAX_ITEMS_PER_VERSION`, `MAX_ITEM_CONTENT_BYTES`) and COL-013 (collaboration rate limits and backpressure). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Scale in a shared surface is not one number. A page with 40 members, a comment thread with 900 replies, a deck with 10 000 cards and a room with 50 sockets all break in different places. These entries fix the bounds per surface, so a limit is stated before a learner hits it.

### COL-190 Bounds per shared surface

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-190.1 to COL-190.3
- **What it does:** States the numeric bound for each shared surface in one place, with what happens at the bound.
- **Rules and edge cases:**
  1. Room participants: 50 sockets plus 200 viewers (`ROOM_MAX_PARTICIPANTS`, COL-082). At the bound, join is refused with `room-full`.
  2. Workspace members: 500 (proposal). At the bound, invites are refused with the count and the limit; existing members are unaffected.
  3. Comments per thread: 2 000 (proposal). At the bound, new replies are refused with a suggestion to start a new thread on the same block.
  4. Open threads per block: 20 (proposal). At the bound, the composer offers the existing threads instead of a new one.
  5. Page blocks: 20 000 (proposal). At the bound, the editor refuses new blocks with a stated limit and suggests splitting the page.
  6. Channel versions: 200 (`MAX_VERSIONS_PER_MANIFEST`). Items per version: 10 000 (`MAX_ITEMS_PER_VERSION`). At the bound, publishing a new version is refused rather than silently dropping the oldest.
  7. Attachment size 25 MB and 200 MB per account (COL-111).
  8. A bound is a constant with a test at the bound and one past it, and the test names the surface.
  9. Reaching a bound never deletes existing content to make room; the refusal is always on the write side.
  10. Every bound is listed in the help sheet for that surface, so the number is discoverable before the refusal.
- **Data:** constants module; no new table.
- **API and events:** refusal codes per surface (`room-full`, `member-limit`, `thread-limit`, `block-limit`, `version-limit`).
- **UI:** each refusal states the number and one alternative action.
- **Repo placement:** constants in `packages/core/src/`, enforcement in the relevant modules.
- **Dependencies:** COL-082, COL-111, HIS-122, COL-013.
- **Acceptance:**
  - [ ] Each bound has a test at the bound and one past it.
  - [ ] No refusal path deletes existing content.
  - [ ] Each bound appears in its surface help sheet.
- **Test plan:** boundary tests per surface; a text test over the help sheets.
- **Sources:** none external. All numbers not already in the repo are proposals.
- **Baseline:** [~] Room capacity and channel version and item bounds exist as constants. [ ] No stated member, thread, block or account bounds.
- **Arabic and RTL:** Refusal sentences use locale digits and a localized plural; the alternative action sits at the inline-end.

### COL-191 A page with many members present

- **Parent / sub-features:** parent COL-190, children COL-191.1 to COL-191.3
- **What it does:** States what a page does when 40 members have it open, since presence and cursor updates can cost more than the edits.
- **Rules and edge cases:**
  1. Presence updates are batched: at most one presence frame per second per page regardless of how many members change state (proposal).
  2. Above 20 concurrent members, cursors are shown only for members the learner follows (COL-008) and for the last three editors; the rest show as presence dots.
  3. Above 30 members, the presence list collapses to a count with a hover list, and the count is live while the names are fetched on open.
  4. Typing indicators are disabled above 10 members, because a row of indicators is noise at that size.
  5. Edit operations are unaffected by member count: they are the payload that matters, and they are never throttled below the rate limit in COL-013.
  6. The page states the current count in the header, so a learner knows why cursors thinned out.
  7. A member joining a page with 40 others loads the presence list as a single payload, not 40 events.
  8. A page that has had more than 50 distinct members over its life shows the member count from membership, not from presence, when nobody is present.
  9. The batching window and the thresholds are constants with a test at each threshold.
  10. Nothing in this entry changes what an edit does; only what is displayed about other people.
- **Data:** no new table. Presence frames batched in the room or page session.
- **API and events:** presence batch frame; thresholds as constants.
- **UI:** collapsed presence at high counts; a line explaining reduced cursors.
- **Repo placement:** presence module, page header view.
- **Dependencies:** COL-083, COL-008, COL-013, COL-002.
- **Acceptance:**
  - [ ] Presence frames do not exceed one per second per page in a test with 40 simulated members.
  - [ ] Cursors thin out at the stated threshold and the header explains it.
  - [ ] A join loads presence in one payload.
  - [ ] Edit throughput is unchanged by member count in a benchmark.
- **Test plan:** load test with simulated members; a benchmark comparing edit throughput at 2 and 40 members.
- **Sources:** none external. All thresholds are proposals.
- **Baseline:** [~] Presence exists as a list in rooms. [ ] No batching, no thresholds, no cursor thinning.
- **Arabic and RTL:** The count in the header uses locale digits; the hover list is logical order and names follow `dir="auto"`.

### COL-192 A long comment thread

- **Parent / sub-features:** parent COL-190, children COL-192.1 to COL-192.3
- **What it does:** States how a thread with hundreds of replies stays usable, and what a reader is told about what they are not seeing.
- **Rules and edge cases:**
  1. A thread renders the first 50 replies and the last 50, with a "load earlier replies" control between them.
  2. The control states how many replies are not loaded, so the gap is a number and not a guess.
  3. Replies are paginated by cursor on sequence, never by offset, so a new reply does not shift a page.
  4. A reply to a comment outside the loaded range loads its parent and shows it as a quoted line, so context is present without loading everything.
  5. Collapsed replies keep their reaction counts and resolve state in the header, so a collapsed thread still shows whether it is settled.
  6. Search inside a thread is a filter over loaded replies plus a server query for the rest, and the result states which it used.
  7. A thread with 2 000 replies refuses new replies (COL-190) and the composer says why with the alternative.
  8. The thread's revision history is not loaded with the thread; it loads per comment on demand.
  9. Scrolling to a specific comment from a notification loads the surrounding window, not the whole thread.
  10. A test asserts that a thread with 900 replies renders 100 initially and that the count of unloaded replies is correct.
- **Data:** no new table; cursor paging on comment sequence.
- **API and events:** thread read with cursor and window parameters.
- **UI:** load-earlier control with the count; quoted parent line.
- **Repo placement:** comment module, thread view.
- **Dependencies:** COL-190, COL-020, HIS-060 (bounded list queries).
- **Acceptance:**
  - [ ] 900 replies render 100 and state 800 unloaded.
  - [ ] Cursor paging with a new reply inserted returns no duplicate.
  - [ ] A reply to an unloaded parent shows the quoted line.
  - [ ] A 2 001st reply is refused with the alternative.
- **Test plan:** render tests with fixture threads; a cursor stability test.
- **Sources:** none external. The 50 and 50 window and the 2 000 cap are proposals.
- **Baseline:** [ ] No comment model exists.
- **Arabic and RTL:** The unloaded count uses locale digits; the quoted parent line is one block with its own direction and a localized prefix.

### COL-193 A workspace with many pages

- **Parent / sub-features:** parent COL-190, children COL-193.1 to COL-193.3
- **What it does:** States what stays fast when a workspace has thousands of pages, and what a learner sees while the rest loads.
- **Rules and edge cases:**
  1. The page list is virtualized and paged by cursor, 50 at a time (proposal), with the total count shown when known and omitted when not.
  2. The list is ordered by last modified by default, with sort options that are server-side, not client-side over a partial list.
  3. A workspace with more than 5 000 pages (proposal) turns off live reordering while the learner scrolls, and shows a "changes since you opened" pill instead.
  4. Search within a workspace runs on the index (COL-120), never by scanning the list.
  5. A member with access to a subset sees counts for that subset only, and the count never reveals the size of the rest.
  6. The first-sync scope (HIS-175) means a new device lists metadata before content, so the list appears before pages open.
  7. A bulk action on a filtered list states the number it will affect before running, and refuses over 200 items (proposal) in one action.
  8. The list keeps scroll position when returning from a page, without a reload.
  9. A workspace with more than 20 000 pages is stated in the workspace settings as a size that may slow search, rather than being silently degraded.
  10. A test asserts that opening a page from a 10 000 page workspace does not load the whole list.
- **Data:** no new table; cursor indexes on workspace and modified time.
- **API and events:** list route with cursor and sort.
- **UI:** virtualized list, changes pill, sort control.
- **Repo placement:** list route, list view.
- **Dependencies:** COL-190, COL-120, HIS-175, HIS-060.
- **Acceptance:**
  - [ ] A 10 000 page list renders 50 rows and a count.
  - [ ] Sort options query the server, asserted by request inspection.
  - [ ] A bulk action over the cap is refused with the number.
  - [ ] Scroll position survives a return from a page.
- **Test plan:** list tests with large fixture workspaces; a bulk refusal test.
- **Sources:** none external. The 5 000, 200 and 20 000 figures are proposals.
- **Baseline:** [ ] No workspace page list exists.
- **Arabic and RTL:** Counts use locale digits; sort labels are localized and the changes pill sits at the inline-end of the header.

### COL-194 Memory and storage on a busy shared page

- **Parent / sub-features:** parent COL-190, children COL-194.1 to COL-194.3
- **What it does:** States how a page that has been open for hours, with many edits and comments, stays within a device's memory.
- **Rules and edge cases:**
  1. An open page keeps at most 5 000 blocks in memory; beyond that blocks are loaded on scroll and released when far off screen (proposal).
  2. Operation history kept in memory for undo is bounded (HIS-018) and does not grow with remote edits.
  3. A page open for more than 8 hours (proposal) offers a reload with state preserved, because long-lived editors leak in ways a test rarely catches.
  4. Comment threads not visible on screen are released, keeping their counts.
  5. Attachment previews are released when off screen; the row keeps its name and size.
  6. The storage used by an open page's drafts and cache is reported in diagnostics, so a learner with a full device has a number.
  7. A page that exceeds the block bound refuses new blocks (COL-190) rather than slowing to a crawl.
  8. A remote operation arriving for a block that is not in memory is applied to storage and re-read when the block is next visible.
  9. Releasing a block never discards unsent text; unsent text is a draft (COL-172) and drafts are never released.
  10. A test opens a 5 000 block page, scrolls through it twice, and asserts memory does not grow monotonically.
- **Data:** no new table; in-memory bounds only.
- **API and events:** editor load and release paths.
- **UI:** reload suggestion after the long-open window; diagnostics numbers.
- **Repo placement:** editor in `apps/web/src/`.
- **Dependencies:** COL-190, HIS-018, COL-172, HIS-093.
- **Acceptance:**
  - [ ] Memory does not grow monotonically across two full scroll passes in a test.
  - [ ] Unsent text survives a block release.
  - [ ] A remote operation on a released block is applied and visible on return.
  - [ ] Diagnostics reports the page's storage use.
- **Test plan:** memory test with a large fixture page; a draft survival test.
- **Sources:** none external. The 5 000 block and 8 hour figures are proposals.
- **Baseline:** [ ] No stated in-memory bounds for the editor.
- **Arabic and RTL:** None in the mechanism; the reload suggestion is one localized sentence with the action beside it.

### COL-195 When a surface is slower than expected

- **Parent / sub-features:** parent COL-190, children COL-195.1 to COL-195.3
- **What it does:** States what the app does when a shared surface responds slowly, so a learner sees a stated state instead of an interface that feels broken.
- **Rules and edge cases:**
  1. An action that has not been acknowledged in 2 seconds shows a pending state on the control that started it (proposal), not a global spinner.
  2. A page load that exceeds 5 seconds shows the loaded portion with a line stating what is still loading, never a blank screen.
  3. A comment post that exceeds 5 seconds becomes a pending comment in the thread with a retry, and the text stays in the composer as a draft.
  4. A presence frame that is more than 10 seconds old is not shown as current; the member list marks staleness rather than showing a stale name as active.
  5. A sync that has not completed in 30 seconds reports "still syncing" with a cancel, rather than appearing stuck.
  6. Every slow state names what is slow: loading, sending, syncing or saving.
  7. A slow state never blocks navigation; a learner can leave and the pending action continues or is cancelled with a stated outcome.
  8. Performance marks are recorded locally for the last 20 slow events, so a report can include real numbers.
  9. Thresholds are constants with tests that force a slow response.
  10. No surface shows a percentage it cannot compute; a progress bar without a known total is an indeterminate indicator.
- **Data:** local `perf_marks` (kind, started_at, duration_ms, surface), capped at 20.
- **API and events:** none; client instrumentation only.
- **UI:** pending states on controls; stale markers; named slow states.
- **Repo placement:** `apps/web/src/` shell and editor.
- **Dependencies:** COL-170, COL-083, HIS-034.
- **Acceptance:**
  - [ ] A forced 3 second response shows a pending state on the control, not a global spinner.
  - [ ] A stale presence frame is marked stale after the window.
  - [ ] A slow state names its kind.
  - [ ] No progress bar appears without a known total.
- **Test plan:** tests with artificially delayed responses; a mark recording test.
- **Sources:** none external. All thresholds are proposals.
- **Baseline:** [ ] No stated slow-state behavior.
- **Arabic and RTL:** Slow-state lines are single localized sentences; the pending indicator sits on the control and does not shift its label.
