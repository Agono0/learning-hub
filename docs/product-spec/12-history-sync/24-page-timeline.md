# 12.24 One timeline per page

**Status:** reachable - `packages/core/src/pages/audit.ts` exists and the import graph reaches it; `packages/core/tests/pages-audit-log.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against the three record families a page timeline would read: `page_snapshots` (the version chain, with `author_id` default `'local'`), `comment_threads` and `comment_comments` (with `author_id`), and `page_audit_log` (`actor_id` default `'local'`, a free-text `action`, a `detail`, indexed on `pageId` plus `createdAt` and on `workspaceId` plus `createdAt`), plus the declared page action set in `packages/core/src/pages/audit.ts` (`AuditAction` is create, edit, rename, lock, unlock, trash, restore, share, and `AUDIT_ACTIONS` lists them). Trash is a state on `workspace_pages` (`deleted_at`, `deleted_root_id`) moved by `trashPage` and `restorePage` in `packages/db/src/repos/pages.ts`. There is no `packages/core/src/timeline/` module, HIS-020 (page version snapshots), HIS-021 (view, compare and restore a version), HIS-029 (activity log), HIS-081 (restoring a container restores its contents), COL-254 (a removed item and its history), HIS-060 (bounded list queries). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Versions, comments, restores and removals are recorded in four places and read as four lists. A learner asking "what happened to this page" has to visit each one and merge the times in their head. These entries define one timeline that reads from the existing records without duplicating them.

### HIS-300 The page timeline

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-300.1 to HIS-300.3
- **What it does:** Shows one chronological list for a page: edits, comments, restores, moves and removals, newest first, with the actor on each row.
- **Rules and edge cases:**
  1. Rows come from the existing version, comment and activity records, read in one query with a union and ordered by time (HIS-060).
  2. Each row shows kind, actor, time and a one-line summary; the detail opens in place.
  3. Rows of the same second keep their recorded order, which is the order they were written.
  4. A timeline row never copies content; it points at the record that holds it.
  5. The timeline appears on the page in a side panel and as a full screen on a narrow viewport.
  6. A page with only one version and no comments shows one row and one sentence, not an empty panel.
  7. The timeline is read-only; every action it offers (compare, restore) is the action of the record it points at.
  8. A test asserts one query per page open and that no row stores content.
- **Data:** no new table; reads versions, comments and activity entries.
- **API and events:** `GET /api/pages/:id/timeline?cursor=`; no event.
- **UI:** side panel on the page with a full-screen variant; one row per event.
- **Repo placement:** `packages/core/src/timeline/index.ts` (new); handler `apps/web/src/server/handlers/pages/[id]/timeline/route.ts` (new); component `apps/web/src/components/timeline/PageTimeline.tsx` (new).
- **Dependencies:** HIS-020, HIS-021, HIS-029, HIS-060.
- **Acceptance:**
  - [ ] One query serves the first page of the timeline.
  - [ ] Same-second rows keep written order.
  - [ ] No row stores content.
  - [ ] A page with one version shows one row and a sentence.
- **Test plan:** a query-count test; an ordering test with same-second rows; a component test for the single-row state.
- **Sources:** none external.
- **Baseline:** [~] Three separate reads exist and nothing unions them: versions through the page history repo, comments through `comment_threads` and `comment_comments`, and page actions through `listPageAudit` (`packages/db/src/repos/page-audit.ts:66`) behind `GET /api/pages/[id]/audit`. No combined timeline exists and `packages/core/src/timeline/` is not there.
- **Arabic and RTL:** The panel mirrors in RTL; summaries are Arabic-ready sentences and times use the learner's calendar setting.

### HIS-301 What the timeline includes and leaves out

- **Parent / sub-features:** parent HIS-300, children HIS-301.1 to HIS-301.2
- **What it does:** Fixes the event set, so the timeline is predictable and does not quietly become an audit log of everything.
- **Rules and edge cases:**
  1. Included kinds: version created, version restored, comment added, comment resolved, page renamed, page moved, page restored from trash, attachment added or removed.
  2. Excluded: presence, cursor moves, reads, notification sends, AI requests, and any event with no change to the page.
  3. A comment edit appears as an edit of the existing row, not as a new row.
  4. A removal appears as a row with a removed marker and no text (COL-254).
  5. An AI-written change appears as a version row with an assistant marker, because it changed the page (COL-047).
  6. An import that created the page appears as one row for the import, not one row per bullet.
  7. A test asserts an excluded kind never appears and that an import is one row.
- **Data:** the event kind set is declared in code; no new table.
- **API and events:** the timeline read filters to the declared kinds.
- **UI:** rows carry a kind label; the filter offers the included kinds only.
- **Repo placement:** `packages/core/src/timeline/kinds.ts` (new).
- **Dependencies:** HIS-300, COL-047, HIS-180, COL-254.
- **Acceptance:**
  - [ ] Only the declared kinds appear.
  - [ ] A comment edit does not add a row.
  - [ ] An import is one row.
  - [ ] An AI change is marked.
- **Test plan:** unit tests per kind; a negative test for excluded kinds; an import test.
- **Sources:** none external.
- **Baseline:** [~] A closed action set is already declared, and it is not this entry's set: `AuditAction` in `packages/core/src/pages/audit.ts` is create, edit, rename, lock, unlock, trash, restore and share, `AUDIT_ACTIONS` lists them, and `page_audit_log.action` is a free-text column typed against that union. Missing from it are any version, comment, move or attachment kind, so the timeline's event set is a new declaration that has to line up with this one rather than a set that already exists.
- **Arabic and RTL:** Kind labels are Arabic-ready; a Latin marker for assistant content sits inside an Arabic sentence without changing its direction.

### HIS-302 Who sees which rows

- **Parent / sub-features:** parent HIS-300, children HIS-302.1 to HIS-302.2
- **What it does:** Filters the timeline by what the reader may see, so a version of a block they cannot read does not appear as a row.
- **Rules and edge cases:**
  1. A row appears only if the reader can read the object it points at, at the time of reading.
  2. A version row whose diff is entirely inside a private block the reader cannot see is omitted, not shown empty (COL-211).
  3. A comment row appears only when the reader can read that comment.
  4. A reader who lost access to the page sees no timeline at all, with the standard denied state.
  5. An owner sees the same rows as anyone else for content they cannot read, because ownership does not grant access to a private block.
  6. The filter runs in the query, not after fetching, so a hidden row cannot leak through a count.
  7. A test asserts a hidden row does not appear and does not affect the count.
- **Data:** none.
- **API and events:** the timeline read applies the filter.
- **UI:** the standard denied state for a lost page; no placeholder rows.
- **Repo placement:** `packages/core/src/timeline/permissions.ts` (new).
- **Dependencies:** HIS-300, COL-211, COL-025, COL-031.
- **Acceptance:**
  - [ ] Hidden rows are absent from both list and count.
  - [ ] A fully private version is omitted.
  - [ ] Ownership does not bypass a private block.
  - [ ] A lost page shows the denied state.
- **Test plan:** authorization tests across roles; a count test; a private-block test.
- **Sources:** none external.
- **Baseline:** [~] A page-level event list exists: `GET /api/pages/[id]/audit` reads `listPageAudit` (`packages/db/src/repos/page-audit.ts:66`), newest first, keyset-paged by `before`, capped by `AUDIT_PAGE_LIMIT`. [ ] No role-based filter is stated in the read path, because the reader takes only a page id, a limit and a cursor, and this entry's visibility rules are about who sees which row.
- **Arabic and RTL:** The denied state copy is Arabic-ready; nothing else is direction-specific.

### HIS-303 A page that was restored

- **Parent / sub-features:** parent HIS-300, children HIS-303.1 to HIS-303.2
- **What it does:** Keeps one timeline across a trash and restore cycle, so a reader can see that the page was removed and came back rather than reading a fresh history.
- **Rules and edge cases:**
  1. A trash row and its restore row both appear, in time order, with the actor of each.
  2. Rows before the trash stay in the timeline; a restore does not reset the history.
  3. A permanent delete followed by a new page with the same name produces two separate timelines, because they are different objects.
  4. A restore that changed the page's parent shows a move row at the restore time.
  5. A page restored from a version keeps the version row and adds a restore row pointing at it.
  6. The timeline states the trash window that applied, so a reader can tell why the gap is the length it is (HIS-004).
  7. A test asserts rows survive a trash and restore cycle and that a same-name new page has its own timeline.
- **Data:** none.
- **API and events:** timeline read joins the trash records.
- **UI:** trash and restore rows with their own labels.
- **Repo placement:** `packages/core/src/timeline/trash.ts` (new).
- **Dependencies:** HIS-300, HIS-001, HIS-004, HIS-081.
- **Acceptance:**
  - [ ] Rows survive a trash and restore cycle.
  - [ ] A restore does not reset history.
  - [ ] A same-name new page has its own timeline.
  - [ ] The trash window is stated.
- **Test plan:** unit tests over a full cycle; a same-name test; a window statement test.
- **Sources:** none external.
- **Baseline:** [~] Trash is a state on the page rather than a separate record: `workspace_pages.deleted_at` and `deleted_root_id` mark it, `trashPage` and `restorePage` in `packages/db/src/repos/pages.ts` move it, and `page_audit_log` records the trash and restore actions with their actor. What is missing is the shared view: no read returns trash rows, restore rows and version rows together in time order.
- **Arabic and RTL:** Trash and restore labels are Arabic-ready; dates use the learner's calendar setting.

### HIS-304 Long timelines

- **Parent / sub-features:** parent HIS-300, children HIS-304.1 to HIS-304.2
- **What it does:** Keeps a page with thousands of events readable by paging on a cursor and grouping by day.
- **Rules and edge cases:**
  1. The first read returns 50 rows and a cursor; each further read returns 50 more (HIS-060).
  2. Rows are grouped under a day heading, and a day heading stays with its first row when a page boundary splits the day.
  3. A cursor is stable when new events arrive, so a reader does not see a duplicate or skip a row.
  4. A page with more than 5,000 events shows a summary per month for older events and detail for the last 90 days (proposal).
  5. Loading more is an explicit action, not an infinite scroll, so a reader can stop at a point.
  6. A timeline that fails to load past a point shows a retry for that page of rows and keeps what it has.
  7. A test asserts cursor stability with new events inserted between reads and the day-heading rule at a boundary.
- **Data:** cursor built from time and record id; no new table.
- **API and events:** `GET /api/pages/:id/timeline?cursor=`.
- **UI:** grouped list with a load-more control and per-page retry.
- **Repo placement:** `packages/core/src/timeline/paging.ts` (new); component `apps/web/src/components/timeline/PageTimeline.tsx`.
- **Dependencies:** HIS-300, HIS-060, HIS-061.
- **Acceptance:**
  - [ ] 50 rows per read with a cursor.
  - [ ] A day heading stays with its first row.
  - [ ] Cursors are stable under new events.
  - [ ] Loading more is explicit.
- **Test plan:** paging tests with inserted rows between reads; a boundary test; a failure-retry test.
- **Sources:** none external; the 5,000-event threshold is our proposal.
- **Baseline:** [~] Paging exists for the page event list: `limit` and a `before` cursor in `listPageAudit` (`packages/db/src/repos/page-audit.ts:66`), surfaced as query parameters on `GET /api/pages/[id]/audit`. [ ] Missing: paging for a combined timeline, since no combined timeline exists, and any bound on the number of pages a reader can walk.
- **Arabic and RTL:** Day headings follow the learner's calendar setting; the list mirrors in RTL and counts use Western digits.

### HIS-305 Exporting a timeline

- **Parent / sub-features:** parent HIS-300, children HIS-305.1 to HIS-305.2
- **What it does:** Lets a member export one page's timeline as a record, with the same permission filter as the on-screen view.
- **Rules and edge cases:**
  1. The export holds one row per event with kind, actor, time and summary, and no page content.
  2. The export applies the reader's permission filter, so it can be shorter than an owner's export of the same page.
  3. An export of a page in trash states the trash window and the restore state.
  4. A CSV and a JSON form are offered, and both carry the same rows in the same order.
  5. The export states the count it capped at when a page exceeds 5,000 events (HIS-304).
  6. An export is generated on demand and is not stored on the server.
  7. A test asserts both forms carry the same rows and that a reader's export excludes hidden rows.
- **Data:** export generated from the read; nothing stored.
- **API and events:** `POST /api/pages/:id/timeline/export`.
- **UI:** export action in the timeline panel with the format choice.
- **Repo placement:** `packages/core/src/timeline/export.ts` (new); handler `apps/web/src/server/handlers/pages/[id]/timeline/export/route.ts` (new).
- **Dependencies:** HIS-300, HIS-302, HIS-304, HIS-203.
- **Acceptance:**
  - [ ] Both formats carry the same rows.
  - [ ] A reader's export excludes hidden rows.
  - [ ] A trashed page's export states the window.
  - [ ] A capped export states its count.
- **Test plan:** a format-parity test; an authorization test; a cap test.
- **Sources:** none external.
- **Baseline:** [ ] No timeline exists, so no timeline export exists.
- **Arabic and RTL:** Timestamps and kind labels follow the app locale; exported text keeps its own direction per row.
