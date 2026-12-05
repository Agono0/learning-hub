# 12.15 Searching and filtering history

**Status:** reachable - `packages/core/src/ai/prompts.ts` exists and the import graph reaches it; `packages/core/tests/history-list-view.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/migrations/035-task-fts.ts` (task full-text search exists), `packages/core/src/ai/prompts.ts` (`NL_SEARCH_SYSTEM` plans keyword queries for the personal library) and HIS-029 (activity log) and HIS-140 (page history). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A history nobody can search is a history nobody uses. These entries state what is searchable, how a result is filtered, and what a learner can do with a slice of history once they find it.

### HIS-210 What history search covers

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-210.1 to HIS-210.3
- **What it does:** States which logs are searchable and what text in them is indexed, so a missing result has an explanation.
- **Rules and edge cases:**
  1. Page history is searchable by author, date, block id and the text of the change when the change carried text.
  2. The activity log is searchable by actor, target, action kind and date. It is not full-text indexed over content, because it holds none.
  3. Comment revisions are searchable by text, author and date, within the comments the learner can read (COL-121).
  4. Trash is searchable by item name and type, and results are labelled as trash (HIS-008).
  5. Import and export receipts are searchable by file name and date, not by content, because they hold no content.
  6. A search never returns an entry for content the learner cannot read; the filter runs before the result leaves the server (COL-121).
  7. Revision text that was masked by the content filter (COL-085) is indexed as masked, so a search cannot recover a masked word.
  8. Deleted comments are not searchable by text; the tombstone has none.
  9. History search covers the retention window only; an entry that expired is not a missing result, it is gone (HIS-200).
  10. A test asserts each log returns a hit for a fixture entry and no hit for an unreadable one.
- **Data:** index rows per log with `log_kind`, `entry_id`, `author`, `at`, `text`, `scope`.
- **API and events:** `GET /api/history/search?log=&q=&from=&to=`.
- **UI:** one search field per log, with a scope selector.
- **Repo placement:** history search module in `packages/core/src/`, routes in `apps/web/src/server/handlers/`.
- **Dependencies:** HIS-029, HIS-140, COL-121, HIS-200.
- **Acceptance:**
  - [ ] A fixture entry is found in each log.
  - [ ] An unreadable entry is never returned, asserted on the body.
  - [ ] Masked text is not recoverable by search.
  - [ ] An expired entry returns nothing and is not labelled missing.
- **Test plan:** route tests per log with marker fixtures; a mask search test.
- **Sources:** none external.
- **Baseline:** [~] Task full-text search exists and the library search planner exists. [ ] No history index, no per-log search.
- **Arabic and RTL:** Arabic queries normalize alef and yeh forms and ignore diacritics, as the personal search does; snippets follow `dir="auto"`.

### HIS-211 Filtering by author, kind and date

- **Parent / sub-features:** parent HIS-210, children HIS-211.1 to HIS-211.3
- **What it does:** States the filters a learner can combine and how they interact, so a filtered view is predictable.
- **Rules and edge cases:**
  1. Filters are: author, action kind, date range, and content target. They combine with AND across types and OR within one type.
  2. A date range is inclusive of both ends in the learner's local dates, converted to stored times at query time.
  3. An author filter lists only members the learner has seen in the workspace, not the whole member list of a workspace they cannot fully read.
  4. A filter combination that cannot match shows an empty state that names the filters in effect, so the learner can loosen one.
  5. Filters are reflected in the URL, so a filtered view can be bookmarked and shared with a member who has the same access.
  6. A shared filtered link never reveals a result the recipient cannot read; the recipient's own permissions apply (COL-121).
  7. Clearing filters is one action, and the clear action appears only when at least one filter is set.
  8. Filter counts shown next to each value are computed under the other active filters, not globally, so the numbers match what a click will produce.
  9. Saved filters are allowed per learner and are local (COL-125 pattern).
  10. A test asserts each filter alone and one combination against a fixture log.
- **Data:** no new table; query parameters.
- **API and events:** history search route with filter parameters.
- **UI:** filter row with author, kind and date; clear action.
- **Repo placement:** history search module, filter UI.
- **Dependencies:** HIS-210, COL-125, HIS-143.
- **Acceptance:**
  - [ ] Each filter alone narrows results as stated.
  - [ ] Filter counts match the result of applying them.
  - [ ] A shared filtered link returns only the recipient's readable results.
  - [ ] The empty state names the active filters.
- **Test plan:** route tests per filter and one combination; a link-sharing test with two accounts.
- **Sources:** none external.
- **Baseline:** [ ] No history filters exist.
- **Arabic and RTL:** The filter row follows reading order and does not mirror; dates use the learner's locale format.

### HIS-212 A slice of history as a document

- **Parent / sub-features:** parent HIS-210, children HIS-212.1 to HIS-212.3
- **What it does:** States what happens when a learner exports a filtered history view, since that is how history leaves the app and gets read by someone else.
- **Rules and edge cases:**
  1. A history export takes the current filters and writes a document with one row per entry: time, actor, kind, target and text where present.
  2. The document states the filters it was produced with and the date range, so a reader knows what is missing.
  3. An export is limited to 5 000 entries (proposal); beyond that the learner is asked to narrow the range rather than getting a truncated file silently.
  4. The export excludes entries the learner cannot read, and states the count of excluded entries it could not include.
  5. Formats are plain text and CSV; there is no PDF history export, because a PDF of a log is harder to check than a table.
  6. Actor names are written as they appeared on the entry, per HIS-140, so the document matches what the learner saw.
  7. A history export is recorded as an export receipt (HIS-182) like any other export.
  8. The document never includes a link to a page the recipient may not open; page references are titles only.
  9. Re-exporting the same filters after new entries appear produces a longer document and states the new count.
  10. A test asserts the document's header names every active filter.
- **Data:** no new table.
- **API and events:** history export route; receipt write.
- **UI:** export action on the filtered history view.
- **Repo placement:** export module, history view.
- **Dependencies:** HIS-211, HIS-182, COL-051.
- **Acceptance:**
  - [ ] The document header names every active filter.
  - [ ] Over the cap the learner is asked to narrow, not truncated.
  - [ ] Excluded entries are counted and stated.
  - [ ] Page references are titles only.
- **Test plan:** export tests with fixture logs and filters; a cap test.
- **Sources:** none external. The 5 000 entry cap is a proposal.
- **Arabic and RTL:** The document is UTF-8 with a stated encoding; Arabic entries are written as stored and the CSV uses a delimiter that does not conflict with Arabic text.
- **Baseline:** [ ] No history export exists.

### HIS-213 History of one block

- **Parent / sub-features:** parent HIS-210, children HIS-213.1 to HIS-213.3
- **What it does:** States what a learner sees when they ask for the history of a single block, which is the most common history question in a shared page.
- **Rules and edge cases:**
  1. A block's history lists every entry that touched it, oldest or newest first with a toggle, and states which order is active.
  2. Each entry shows the actor, the time and a diff of the block's text at that point.
  3. The list includes entries from before the block moved, because the block id did not change (HIS-173).
  4. An entry that touched the block as part of a larger operation (a page paste) is shown with a note that it affected more than this block.
  5. A block that was deleted and restored keeps its history across the delete, and the history marks the gap.
  6. A block the learner cannot read has no history view at all, not an empty one (HIS-143).
  7. The history view offers restore-this-block from any entry, which applies as a block-level restore (HIS-144).
  8. The list is capped at the retention window and states the oldest entry still available.
  9. Opening a block's history does not load the page's whole history; it queries by block id.
  10. A test asserts a block's history after a move and after a delete and restore contains the expected entries in order.
- **Data:** no new table; query by block id on the history table.
- **API and events:** `GET /api/pages/:id/history?block=`.
- **UI:** block menu with a history action opening a side panel.
- **Repo placement:** history module, page view.
- **Dependencies:** HIS-140, HIS-173, HIS-144, HIS-143.
- **Acceptance:**
  - [ ] A moved block's history includes entries from before the move.
  - [ ] A delete and restore keeps the history with a marked gap.
  - [ ] The panel loads by block id only, asserted on the query.
  - [ ] Restore from an entry produces a block-level restore.
- **Test plan:** integration tests with move, delete and restore fixtures; a query inspection test.
- **Sources:** none external.
- **Baseline:** [~] Block-scoped restore exists: `restoreSelectedBlocks` in `packages/core/src/history/block-restore.ts:45` replaces each selected block and every descendant it had in the chosen version, soft-deletes a current block that sat under a selected one, and touches nothing else. [ ] No view lists one block's history: neither `listStoredPageHistory` in `packages/db/src/repos/page-history.ts` nor the list rules in `packages/core/src/history/list-view.ts` take a block id, and no search index or filter exists over history at all.
- **Arabic and RTL:** The side panel opens at the inline-end in both directions; diffs render per line with the line's own direction.

### HIS-214 History search performance

- **Parent / sub-features:** parent HIS-210, children HIS-214.1 to HIS-214.3
- **What it does:** States the bounds that keep history search fast on a large workspace, so the feature does not become the reason the app feels slow.
- **Rules and edge cases:**
  1. A history query returns at most 100 results per page and pages by cursor (HIS-060 pattern).
  2. The index covers the retention window only; rows outside it are not indexed and are not scanned at query time.
  3. A query without a date filter uses a default window of 90 days (proposal) and states it, with an action to search the full window.
  4. A search over the activity log is scoped to one workspace; a cross-workspace search is a separate query per workspace, capped at 5 workspaces per request (proposal).
  5. A query that would scan more than 100 000 index rows returns partial results with a "narrow your search" line rather than timing out silently.
  6. The index is updated on write, in the same transaction group where possible, and a failed index write never fails the history write (COL-122 pattern).
  7. A rebuild of the history index is available in diagnostics and is idempotent.
  8. Query time is recorded for the last 20 slow queries with the filter shape, never the query text, so privacy is kept and a slow shape is still findable.
  9. A test measures a 10 000 entry fixture query and asserts it completes under the stated budget.
  10. Nothing in this entry changes the retention windows; it only bounds how they are searched.
- **Data:** index tables per log; `history_query_marks` capped at 20.
- **API and events:** history search route with cursor.
- **UI:** "narrow your search" line; a default-window note.
- **Repo placement:** history search module, diagnostics view.
- **Dependencies:** HIS-210, HIS-060, COL-122, HIS-205.
- **Acceptance:**
  - [ ] A page returns at most 100 results with a cursor.
  - [ ] A no-date query states its default window.
  - [ ] A scan over the cap returns partial results with the narrow line.
  - [ ] The slow-query record holds the filter shape and not the text.
- **Test plan:** performance test on a 10 000 entry fixture; a privacy assertion on the marks record.
- **Sources:** none external. The 90 day default, 5 workspace cap and 100 000 row cap are proposals.
- **Baseline:** [ ] No history index exists.
- **Arabic and RTL:** Counts and windows use locale digits; the narrow-your-search line is one localized sentence.

### HIS-215 Answering "what changed while I was away"

- **Parent / sub-features:** parent HIS-210, children HIS-215.1 to HIS-215.3
- **What it does:** States the one query people actually make, as a first-class view rather than a search they have to construct.
- **Rules and edge cases:**
  1. The view takes a "since" time, defaulting to the learner's last visit to that workspace, and lists changes grouped by page.
  2. Each group states the pages' change count, the members who changed it, and the newest change time.
  3. A page the learner cannot read never appears, and the view does not state that something was hidden.
  4. The view covers content changes and comment activity; membership and settings changes appear in a separate short section, so access changes are not buried.
  5. An "away" period longer than the retention window is stated as partial: the view says it can only cover the window.
  6. A learner with more than 50 changed pages (proposal) sees the 50 most recently changed with a count of the rest and an action to see all.
  7. The view is read-only; opening a page from it does not mark anything as read.
  8. The view is not a notification and does not repeat anything already notified; it is the summary a learner asks for.
  9. Each group's counts match the page's own history filtered to the same range, asserted by a test.
  10. The view states its range explicitly with two dates, never as "recently".
- **Data:** no new table; query over history and activity entries.
- **API and events:** `GET /api/workspaces/:id/changes?since=`.
- **UI:** grouped list with page name, count, members and time; a separate access section.
- **Repo placement:** workspace changes route, view.
- **Dependencies:** HIS-210, HIS-211, HIS-143, HIS-200.
- **Acceptance:**
  - [ ] Groups match page history filtered to the same range in a test.
  - [ ] An unreadable page is absent with no hint.
  - [ ] A range beyond the window is labelled partial.
  - [ ] The range is shown as two dates.
- **Test plan:** route tests with fixture histories; a permission test; a range-label test.
- **Sources:** none external. The 50 page cap is a proposal.
- **Baseline:** [ ] No changes-since view exists.
- **Arabic and RTL:** Dates use the learner's locale format; group headers use locale digits and localized plurals for member counts.
