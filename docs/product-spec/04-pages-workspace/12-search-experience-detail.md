# 04.12 Search experience in detail

**Status:** reachable - `apps/web/app/search/page.tsx` exists and the import graph reaches it; `apps/web/tests/dom/search-page-marks.test.tsx` imports it; not driven in a browser.

The search surface a person actually uses: typing, filtering, reading results, refining, and what happens when the answer is not there. PGS-040 owns the search contract across kinds, PGS-041 the operator grammar and saved searches, PGS-042 search with meaning, and PGS-060 the command palette. This file specifies the result page and the query experience around them.

Research: `../research/obsidian-inventory-08-search.md` (search operators, result ordering and context display), `../research/logseq-inventory-03-journals-graph-search.md` (search surfaces and filters), `../research/capacities-inventory-03-search-queries.md` (query and filter surfaces), `../research/tana-inventory-02-live-search.md` (live search and result refinement). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/db/src/repos/search.ts` searches 17 kinds with a LIKE fallback, and `apps/web/src/lib/search-kinds.ts` restates the kind union and label map for the web app.
- `apps/web/src/lib/recent-searches.ts` stores recent queries per device.
- `apps/web/app/search/page.tsx` exists as a search page. `apps/web/src/components/CommandPalette.tsx` is the palette.
- There is no filter model, no result ranking explanation, no result count API and no search history beyond recent queries.

### PGS-200 [ ] Search as you type and query states

- **Parent / sub-features:** parent PGS-040. Children PGS-200.1 debounce and cancellation, PGS-200.2 empty query, PGS-200.3 no results, PGS-200.4 query too broad.
- **What it does:** Typing updates results after a short pause, a newer keystroke cancels the older request, and each query state says what it means: empty, searching, no results, too many results, and error.
- **Rules and edge cases:**
  1. The debounce is 150 ms, and a request in flight is aborted when a newer one starts, so a slow response can never overwrite a newer result set.
  2. The empty query state shows recent queries and recent pages, not an empty panel, and it says that recent items are per device.
  3. The no results state names the query, offers the three most likely causes (a filter that excludes everything, a typo, a kind that is turned off) and one action per cause.
  4. A query that matches more than the result cap says "showing the first 200 of many" and offers the filters most likely to narrow it, ranked by how much they would cut.
  5. A search error keeps the typed query, shows the reason and a retry, and never renders as "no results", because an error that reads as an empty result teaches the wrong lesson.
  6. A one character query is not searched and the panel says a second character is needed, so a single letter does not scan the whole workspace.
  7. Pasting a long query over 500 characters truncates for the request and shows a note that the rest is ignored, and the full text stays in the field.
  8. The result count is announced on each change through a polite live region, coalesced so a burst of keystrokes produces one announcement.
- **Data:** none new.
- **API and events:** `GET /api/search?q=&kinds=&filters=&cursor=`; returns `{total, capped, results, tookMs}`; emits `search.performed` with the query length and the result count, never the query text.
- **UI:** a result page with four query states, a live count, a narrowing suggestion list, a retry on error, and a paste note.
- **Repo placement:** `packages/core/src/search/query-state.ts` (new), handler `apps/web/src/server/handlers/search/route.ts` (new), page `apps/web/app/search/page.tsx` (exists, extended), tests `apps/web/tests/search-states.test.ts` (new).
- **Dependencies:** PGS-040, PGS-041, PGS-060.
- **Acceptance:**
  - [ ] A newer keystroke aborts the older request and no stale result set renders.
  - [ ] An error never renders as no results.
  - [ ] A one character query is not searched and says why.
  - [ ] A capped result set states the cap and offers narrowing filters.
- **Test plan:** abort test with a delayed first response; error injection; one character test; cap test with 201 matches; announcement coalescing test.
- **Sources:** `../research/obsidian-inventory-08-search.md` and `../research/tana-inventory-02-live-search.md` (live search behavior only); our debounce and cap numbers are proposals.
- **Baseline:** [~] `packages/db/src/repos/search.ts` searches 17 kinds; there is no query state model, no cap message and no count.
- **Arabic and RTL:** The query field isolates its own direction, results keep their own direction, and the count uses the interface numerals.

### PGS-201 [ ] Filters and facets on the result page

- **Parent / sub-features:** parent PGS-040. Children PGS-201.1 kind filter, PGS-201.2 property and tag filter, PGS-201.3 date range, PGS-201.4 filter state in the URL.
- **What it does:** Results can be narrowed by kind, by tag, by property value and by a date range. Each filter shows how many results it would leave, and the whole filter state lives in the URL so a result set can be shared or reloaded.
- **Rules and edge cases:**
  1. Every filter option shows its result count before it is applied, and an option with zero results is shown greyed with a zero rather than hidden, so a user knows it was considered.
  2. Kind filters are the 17 kinds from `search-kinds.ts`, grouped as content, learning and system, and the group can be toggled as a whole.
  3. A tag filter accepts several tags with an any or all switch, and the switch is visible text, not an icon.
  4. A property filter offers only properties that exist in the result set, with their types, and a value editor matching the type.
  5. A date range filters on the modified date by default, with a visible control to switch to created, and the active field is named in the filter chip.
  6. Filters serialize to the URL in a stable order, so the same selection always produces the same link, and an unknown filter in a URL is reported in a banner and ignored rather than failing the search.
  7. Clearing all filters keeps the query and returns to the unfiltered set, and each chip can be removed on its own.
  8. A filter that leaves zero results shows the no results state with the filter named as the cause, not a generic message.
- **Data:** none new; filters are query parameters.
- **API and events:** reuse `GET /api/search` with `kinds`, `tags`, `tagMode`, `props`, `from`, `to`, `dateField`; emits `search.filtered` with the filter keys, never the values.
- **UI:** a filter rail on wide screens and a filter sheet on narrow ones, chips with counts, a tag any or all switch, a date field selector, and a per chip remove.
- **Repo placement:** `packages/core/src/search/filters.ts` (new), URL codec `apps/web/src/lib/search-filters.ts` (new), tests `packages/core/tests/search-filters.test.ts` (new).
- **Dependencies:** PGS-200, PGS-050, PGS-140.
- **Acceptance:**
  - [ ] Every filter option shows a count, including zero.
  - [ ] The tag any or all switch is visible text.
  - [ ] The same selection always serializes to the same URL.
  - [ ] An unknown URL filter is reported and ignored.
- **Test plan:** count test per facet; URL round trip with 6 combinations; unknown filter test; zero result filter test.
- **Sources:** `../research/obsidian-inventory-08-search.md` and `../research/capacities-inventory-03-search-queries.md` (filter surfaces only); our URL stability rule.
- **Arabic and RTL:** Filter chips follow the interface direction, tag names keep their own direction, and the date range uses the interface calendar and numerals.

### PGS-202 [ ] Result rows: context, highlighting and grouping

- **Parent / sub-features:** parent PGS-040. Children PGS-202.1 context snippet, PGS-202.2 match highlighting, PGS-202.3 grouping by kind, PGS-202.4 row actions.
- **What it does:** A result row shows where the match is: the page title, the block or line that matched with the terms marked, and the parent path. Results group by kind by default and can be shown as one ranked list.
- **Rules and edge cases:**
  1. The snippet is the matched line trimmed to 160 characters around the first match, with each term marked, and a second match in the same line is marked too.
  2. Highlighting matches what the search matched, including a folded Arabic form, so a search for a word without diacritics marks the text that has them.
  3. Grouping shows each kind with its count and the first five rows, and a group expands in place without losing the scroll position of the others.
  4. The ungrouped list ranks across kinds and shows the kind as a label on each row, and the choice is remembered per device.
  5. A row action opens the page at the matched block, not at the top, and the block is briefly marked when it arrives.
  6. A row for a page the viewer cannot read never appears, and a row for a trashed page appears only with the trash filter on and carries a trashed label.
  7. A row's accessible name is the page title, the kind and the match count, so a screen reader user hears the structure without reading the snippet.
  8. A snippet is never truncated inside a word in Arabic; the cut happens at a grapheme boundary.
- **Data:** none new.
- **API and events:** reuse `GET /api/search`; each result carries `{kind, pageId, blockId, title, path, snippet, matchCount}`.
- **UI:** grouped and ungrouped result list, marked snippets, kind labels, a block jump with a brief mark, and row accessible names.
- **Repo placement:** `packages/core/src/search/snippet.ts` (new), component `apps/web/src/components/search/ResultRow.tsx` (new), tests `packages/core/tests/search-snippet.test.ts` (new).
- **Dependencies:** PGS-200, PGS-040, PGS-084.
- **Acceptance:**
  - [ ] Highlighting marks a folded Arabic match in text that carries diacritics.
  - [ ] A row opens at the matched block and briefly marks it.
  - [ ] Grouping remembers the choice per device.
  - [ ] A snippet cut in Arabic happens at a grapheme boundary.
- **Test plan:** snippet unit tests with 8 shapes; folded match test; block jump test; grouping persistence test.
- **Sources:** `../research/obsidian-inventory-08-search.md` (context display, behavior only); our snippet width.
- **Arabic and RTL:** Snippets render in their own direction, marks use a background visible in both directions, and the parent path is isolated so its separators do not reorder.

### PGS-203 [ ] Search history and query suggestions

- **Parent / sub-features:** parent PGS-040. Children PGS-203.1 recent queries, PGS-203.2 query suggestions, PGS-203.3 clear history.
- **What it does:** The search page offers recent queries and, while typing, suggestions built from the user's own history and from page titles. Nothing is suggested from other people's searches.
- **Rules and edge cases:**
  1. Recent queries are stored per device, capped at 20, deduplicated case-insensitively, and the oldest drops first.
  2. A suggestion list shows at most 8 items: recent queries first, then page titles matching the typed prefix.
  3. Suggestions never include a page the viewer cannot read, and never include a query that was run only inside a different workspace.
  4. Selecting a suggestion fills the query field without running the search until the user confirms, so a suggestion is a starting point.
  5. Clearing history asks once and clears only the current device, and says so, because history is not synced.
  6. A query is stored only when the search returned at least one result, so a typo does not pollute the list.
  7. History is not sent to the server, and the search event carries the query length and result count only.
- **Data:** device local `recent_searches` (exists in `apps/web/src/lib/recent-searches.ts`) extended with a result count; no table.
- **API and events:** none new; emits `search.history.cleared` locally only.
- **UI:** recent query list on the empty state, a suggestion dropdown while typing, and a clear history action with one confirmation.
- **Repo placement:** `apps/web/src/lib/recent-searches.ts` (exists, extended), tests `apps/web/tests/search-history.test.ts` (new).
- **Dependencies:** PGS-200, PGS-065, PGS-063.
- **Acceptance:**
  - [ ] Recent queries are capped at 20 and deduplicated case-insensitively.
  - [ ] A suggestion never includes an unreadable page.
  - [ ] Selecting a suggestion does not run the search immediately.
  - [ ] A query with no results is not stored.
- **Test plan:** cap and dedup test; permission test; suggestion selection test; no result storage test; clear history test.
- **Sources:** our design; `../research/obsidian-inventory-08-search.md` for the recent search surface only.
- **Baseline:** [~] `apps/web/src/lib/recent-searches.ts` stores recent queries per device; there is no suggestion list and no clear action.
- **Arabic and RTL:** Query text keeps its own direction in the list, the list follows the interface direction, and a suggestion is matched on the folded Arabic form so a query without diacritics finds a page with them.

### PGS-204 [ ] Search across workspaces and scope control

- **Parent / sub-features:** parent PGS-040. Children PGS-204.1 scope control, PGS-204.2 cross workspace results, PGS-204.3 scope and permissions.
- **What it does:** Search runs inside one workspace by default, and a user who belongs to several can widen it to all of them. A widened result names the workspace on each row, and a workspace the viewer cannot read contributes nothing.
- **Rules and edge cases:**
  1. The scope control offers this workspace and all workspaces, and the current scope is visible in the search field, not hidden in a menu.
  2. A cross workspace row shows the workspace name as a label, and two pages with the same title in different workspaces are distinguishable.
  3. A workspace the viewer has no read access to is not searched at all, and the result count does not include it.
  4. Filters apply across workspaces only for tags and properties that exist in the current workspace, and a tag that exists only elsewhere is offered with a note.
  5. The scope choice is per device and resets to this workspace on a new device, because a cross workspace search is a deliberate act.
  6. A saved search stores its scope, and opening a saved search from another workspace offers to switch scope rather than silently searching the wrong one.
  7. Cross workspace search has a lower result cap than a single workspace search and states both numbers when it caps.
- **Data:** none new.
- **API and events:** `GET /api/search?scope=workspace|all`; emits `search.performed` with the scope and the workspace count.
- **UI:** a scope control in the search field, a workspace label per row, a scope note on saved searches, and a cap message naming both numbers.
- **Repo placement:** `packages/core/src/search/scope.ts` (new), handler scope handling in `apps/web/src/server/handlers/search/route.ts` (new), tests `packages/core/tests/search-scope.test.ts` (new).
- **Dependencies:** PGS-200, PGS-007, PGS-021, PGS-071.
- **Acceptance:**
  - [ ] The current scope is visible without opening a menu.
  - [ ] A cross workspace row names its workspace.
  - [ ] A workspace without read access contributes no results.
  - [ ] Opening a saved search with another scope offers a switch.
- **Test plan:** two workspace fixture; permission test; saved search scope test; cap message test.
- **Sources:** our design; `../research/obsidian-inventory-08-search.md` for search surfaces only.
- **Baseline:** [ ] there is no workspace entity, so no scope control exists.
- **Arabic and RTL:** Workspace names render in their own direction as row labels, the scope control follows the interface direction, and counts use the interface numerals.

### PGS-205 [ ] Search ranking, explanation and ordering controls

- **Parent / sub-features:** parent PGS-040. Children PGS-205.1 default ranking, PGS-205.2 explanation, PGS-205.3 explicit sort.
- **What it does:** Results come back in a stated order, and the order can be explained and overridden. The explanation says which signals put a row where it is, in plain words, without exposing a score formula the user cannot act on.
- **Rules and edge cases:**
  1. Default order is exact title match first, then title prefix, then alias match, then body match, then recency within each band, and the order is documented on the page in one line.
  2. The explanation for a row lists up to three signals (title match, alias, tag, body, recent edit) and never a numeric score, because a number invites tuning that the user cannot control.
  3. Explicit sorts are relevance, last modified, created and title, and each sort states its tie breaker.
  4. A title sort uses the interface collation, so Arabic titles sort by their letters and not by code point, and Latin titles sort case-insensitively.
  5. An explicit sort is kept in the URL and survives a filter change.
  6. A row whose only match is in a property says so in the explanation, and the snippet then shows the property value rather than a body line.
  7. Relevance ranking never puts a trashed or archived page above a live one when both match equally.
- **Data:** none new.
- **API and events:** reuse `GET /api/search` with `sort`; each result carries `signals[]`.
- **UI:** a sort control, a per row explanation toggle, one line describing the default order, and a property match snippet.
- **Repo placement:** `packages/core/src/search/ranking.ts` (new), tests `packages/core/tests/search-ranking.test.ts` (new).
- **Dependencies:** PGS-200, PGS-202, PGS-040.
- **Acceptance:**
  - [ ] The default order is stated on the page in one line.
  - [ ] An explanation lists at most three signals and no numeric score.
  - [ ] Arabic title sort uses letter collation, not code points.
  - [ ] A trashed page never ranks above a live page on equal relevance.
- **Test plan:** ranking band tests with a fixture of 12 rows; collation test with 6 Arabic titles; sort persistence test; trashed tie test.
- **Sources:** our design; `../research/obsidian-inventory-08-search.md` for the ordering signals a search surface exposes, behavior only; no vendor ranking formula is adopted.
- **Baseline:** [~] `packages/db/src/repos/search.ts` returns rows with no signals and no sort control.
- **Arabic and RTL:** The explanation follows the interface language, titles inside it are isolated, and the title sort uses Arabic letter order.

### PGS-206 [ ] Search on a large workspace: budgets and states

- **Parent / sub-features:** parent PGS-040. Children PGS-206.1 time budget, PGS-206.2 slow query state, PGS-206.3 index staleness, PGS-206.4 degraded mode.
- **What it does:** Search stays usable as a workspace grows. Each query has a budget, a slow query shows what it is doing, a stale index is visible, and a degraded search says which part is missing instead of pretending to be complete.
- **Rules and edge cases:**
  1. The target is 120 ms for a query on a 50,000 page workspace, stated as a proposal, and the result carries the measured time so the target can be checked.
  2. A query over 1 second shows a slow state with a cancel action, and a cancelled query leaves the previous results with their query text.
  3. An index that is behind the last write by more than 30 seconds shows a "results may be out of date" line with the lag, and the line clears itself when the index catches up.
  4. Degraded mode (index unavailable) falls back to the LIKE path in `packages/db/src/repos/search.ts`, labels results as a basic search, and hides the ranking explanation because there is no ranking to explain.
  5. The LIKE fallback is limited to the current workspace and to 50 results, and states both limits.
  6. A query that hits the statement timeout returns the first page of results with a partial marker, never an error, when at least one result was produced.
  7. Indexing progress is visible in settings with the count of pages pending, so a user can tell a slow search from a lagging index.
- **Data:** `search_index_state(workspace_id, indexed_pages, pending_pages, last_write_at, last_index_at)`. New migration, number assigned at implementation.
- **API and events:** reuse `GET /api/search`; emits `search.slow` with the measured time and the result count.
- **UI:** a slow state with cancel, a staleness line with lag, a basic search label, a partial results marker, and an indexing progress row in settings.
- **Repo placement:** `packages/core/src/search/budget.ts` (new), worker `apps/worker/src/search-index.ts` (new), tests `packages/core/tests/search-budget.test.ts` (new).
- **Dependencies:** PGS-200, PGS-030, PGS-031.
- **Acceptance:**
  - [ ] A query over 1 second shows a cancel action.
  - [ ] An index lag over 30 seconds is stated with the lag.
  - [ ] Degraded mode labels results as basic and hides the explanation.
  - [ ] A timeout with partial results returns them with a partial marker.
- **Test plan:** timing test with an artificial delay; lag test with a clock; degraded mode test with the index disabled; timeout with one result.
- **Sources:** our design; budgets are proposals.
- **Baseline:** [ ] no index, no budget and no staleness reporting exist.
- **Arabic and RTL:** Time and lag values use the interface numerals and units, and state lines follow the interface language.

### PGS-207 [ ] Search result actions and bulk actions

- **Parent / sub-features:** parent PGS-040. Children PGS-207.1 row actions, PGS-207.2 multi select, PGS-207.3 bulk actions and their limits.
- **What it does:** From a result row a user can open, open in a split, copy a link, add a tag, move to a folder, or trash. Several rows can be selected and acted on together, with a preview of what will change.
- **Rules and edge cases:**
  1. Row actions are open, open in split, copy link, copy title, add tag, move, trash, and each states its shortcut in the menu.
  2. Multi select uses a checkbox per row and Shift click for a range, and the selected count is announced on each change.
  3. Bulk actions are add tag, remove tag, move and trash, and each shows the count and a sample of titles before it runs.
  4. A bulk action is limited to 100 rows and refuses more with the count, because each row is a separate write.
  5. A bulk action on a selection that includes a locked page skips it and reports the skip with the page title.
  6. A bulk trash is reversible for the retention window and the confirmation says where the pages go.
  7. A bulk action reports a result line with applied, skipped and failed counts, and the failed rows stay selected for a retry.
  8. Copy link copies the id URL, not the slug URL, so the link works after a rename.
- **Data:** none new.
- **API and events:** `POST /api/search/bulk` with `{action, pageIds, payload}`; emits `search.bulk.applied` with the three counts.
- **UI:** a row menu, checkboxes with a selection bar, a preview list, a result line, and failed rows kept selected.
- **Repo placement:** `apps/web/src/components/search/ResultActions.tsx` (new), handler `apps/web/src/server/handlers/search/bulk/route.ts` (new), tests `apps/web/tests/search-bulk.test.ts` (new).
- **Dependencies:** PGS-202, PGS-147, PGS-143.
- **Acceptance:**
  - [ ] A selection over 100 rows is refused with the count.
  - [ ] A locked page in a selection is skipped and named.
  - [ ] A bulk result reports applied, skipped and failed.
  - [ ] Copy link copies the id URL.
- **Test plan:** range select test; 101 row refusal; locked page skip; failure and retry test.
- **Sources:** our design; `../research/obsidian-inventory-08-search.md` for result actions only.
- **Baseline:** [ ] no result actions or bulk actions exist.
- **Arabic and RTL:** The selection bar follows the interface direction, titles in the preview keep their own direction, and counts use the interface numerals.

### PGS-208 [ ] Search empty, denied and offline states

- **Parent / sub-features:** parent PGS-040. Children PGS-208.1 empty workspace, PGS-208.2 denied scope, PGS-208.3 offline search.
- **What it does:** The states that are not about results: a workspace with nothing to search, a scope the viewer cannot use, and a device with no network. Each says what is true and what can be done.
- **Rules and edge cases:**
  1. An empty workspace shows a search panel with no recent items and a short line about what will be searchable, not a spinner.
  2. A denied scope shows which scope was refused and offers the scopes that are allowed, and never falls back silently.
  3. Offline, search covers the locally available pages and says so, with the count of pages searched and the count that could not be searched.
  4. An offline query that matches nothing locally offers to retry when the connection returns, and the offer is one line, not a dialog.
  5. A search started offline and completed online does not duplicate results, because the online query replaces the local set rather than appending.
  6. A stale local index offline is stated with the time of its last update.
  7. A denied result row (a page the viewer lost access to while the list was open) shows a removed state on that row only, and keeps the rest of the list.
- **Data:** none new.
- **API and events:** none new.
- **UI:** empty panel, denied panel with allowed scopes, offline line with two counts, retry offer, and a per row removed state.
- **Repo placement:** `apps/web/src/components/search/SearchStates.tsx` (new), tests `apps/web/tests/search-offline.test.ts` (new).
- **Dependencies:** PGS-200, PGS-030, PGS-204.
- **Acceptance:**
  - [ ] An empty workspace shows no spinner and no recent items.
  - [ ] A denied scope offers the allowed scopes.
  - [ ] Offline search states how many pages were searched and how many were not.
  - [ ] A connection returning replaces the local result set instead of appending.
- **Test plan:** offline test with a partial local store; reconnect test; denied scope test; per row removed test.
- **Sources:** our design; `../research/obsidian-inventory-05-sync.md` for offline availability only.
- **Baseline:** [ ] no offline search path exists.
- **Arabic and RTL:** State lines follow the interface language, counts use the interface numerals, and the scope names render in their own direction.

### PGS-209 [ ] Search result export and shareable result links

- **Parent / sub-features:** parent PGS-040. Children PGS-209.1 result link, PGS-209.2 export a result set, PGS-209.3 what a link reveals.
- **What it does:** A result set can be shared as a link that reproduces the query and filters, and exported as a list. The link carries the query and filters only, never the results, so it never exposes a page the recipient cannot read.
- **Rules and edge cases:**
  1. The link encodes the query, the filters, the sort and the scope, and opening it re-runs the search for the recipient.
  2. A link never contains page ids or result rows, so it cannot leak a page title to someone without access.
  3. A link longer than 2,000 characters drops the sort and then the filters from the encoded form, in that order, and says what was dropped.
  4. The export writes a list with title, kind, path, last modified and the link to each page, as CSV or Markdown, with the same scope and access limits stated in a header.
  5. An export over 1,000 rows asks for confirmation with the count and streams the file.
  6. A result link opened by someone without access to the scope shows the denied state naming the scope, not an empty result list.
  7. A result link is not a share link: it does not grant access to anything, and the share dialog says so in one line.
- **Data:** none new.
- **API and events:** `GET /api/search/export?format=csv|md`; emits `search.exported` with the row count.
- **UI:** a share control that copies the link, a note that the link carries no results, an export control, and a dropped-parameter note.
- **Repo placement:** `packages/core/src/search/export.ts` (new), handler `apps/web/src/server/handlers/search/export/route.ts` (new), tests `packages/core/tests/search-export.test.ts` (new).
- **Dependencies:** PGS-201, PGS-204, PGS-106.
- **Acceptance:**
  - [ ] A result link contains no page ids and no titles.
  - [ ] A link over 2,000 characters drops sort then filters and says so.
  - [ ] A recipient without the scope sees the denied state.
  - [ ] The export states its scope and access limits in a header.
- **Test plan:** link content inspection test; length test with a large filter set; recipient permission test; export header test.
- **Sources:** our design; `../research/obsidian-inventory-08-search.md` for search surfaces only.
- **Baseline:** [ ] no result link or export exists.
- **Arabic and RTL:** The encoded query keeps the user's text, the exported list follows the interface direction, and CSV is UTF-8 with a byte order mark so Arabic titles open correctly.

### PGS-210 [ ] Search accessibility and RTL

- **Parent / sub-features:** parent PGS-012. Children PGS-210.1 field and combobox, PGS-210.2 result list, PGS-210.3 filters, PGS-210.4 announcements.
- **What it does:** Search is usable with a keyboard and a screen reader in both directions: the field, the suggestion list, the result list, the filters and the counts all have names and states that a screen reader can read.
- **Rules and edge cases:**
  1. The search field is a combobox with `aria-expanded`, `aria-controls` and an active descendant, and the active option is announced when it changes.
  2. The result list is a list of links with a heading per group, and the group heading carries its count.
  3. The result count is announced once per query through a polite live region, and a query in flight is announced as busy rather than as a changing count.
  4. Filter chips are buttons with a remove action in the name, and the filter panel is a labelled group with a clear all action.
  5. The query field isolates its own direction, results keep their own direction, and a snippet cut in Arabic ends at a grapheme boundary.
  6. Marks in a snippet are `<mark>` elements so a screen reader can skip to them, and the mark is visible in both directions.
  7. At 200 percent zoom the filter rail becomes a sheet and the result rows wrap without horizontal scrolling.
  8. The sort control is a labelled select with the current value in its name, and changing it announces the new order once.
- **Data:** none.
- **API and events:** none.
- **UI:** combobox semantics, grouped lists with counts, a live count, filter chips as buttons, `<mark>` snippets, and a reflow rule.
- **Repo placement:** `apps/web/src/components/search/` (new components above), tests `apps/web/tests/search-a11y.test.ts` (new).
- **Dependencies:** PGS-200 to PGS-209, PGS-012.
- **Acceptance:**
  - [ ] The active option is announced when it changes.
  - [ ] A group heading carries its count.
  - [ ] A query in flight is announced as busy, not as a changing count.
  - [ ] At 200 percent zoom the filter rail becomes a sheet.
- **Test plan:** keyboard script for query, suggestion, result and filter; axe run on the page; screen reader check of the count; zoom check.
- **Sources:** our design; `../research/obsidian-inventory-08-search.md` for the surfaces only.
- **Baseline:** [~] `apps/web/app/search/page.tsx` and `CommandPalette.tsx` exist; neither implements these semantics.
- **Arabic and RTL:** The field and result list follow the interface direction, each result isolates its own direction, and numerals follow the interface setting.

### PGS-211 [ ] Search analytics for the workspace owner

- **Parent / sub-features:** parent PGS-040. Children PGS-211.1 zero result queries, PGS-211.2 popular queries, PGS-211.3 privacy of search analytics.
- **What it does:** A workspace owner can see which queries found nothing and which queries are used most, so missing content and bad naming become visible. The report is aggregated, and it never shows who searched what.
- **Rules and edge cases:**
  1. Only queries with zero results and the top 50 queries by count are reported, with counts and no user identifiers.
  2. A query is normalized for grouping (trimmed, case folded, folded Arabic forms) and the report shows the normalized form with the count of variants.
  3. Search analytics are off by default and the setting states exactly what is stored when on: the normalized query and the result count.
  4. A member can see that analytics are on in the workspace settings, and the setting is owner only to change.
  5. Turning analytics off deletes the stored rows within one minute, and the report page says the history is gone rather than showing zeros.
  6. A zero result query row offers a create page action with the query as the title.
  7. A query that matches only pages the searching user could not read is not reported as zero result, because that would leak the existence of restricted content.
  8. The report is limited to the last 90 days and states the window.
- **Data:** `search_stats(workspace_id, normalized_query, result_count, day, hits)` aggregated per day with no user column. New migration, number assigned at implementation.
- **API and events:** `GET /api/search/stats`; emits `search.stats.toggled`.
- **UI:** a report page with two lists, the window stated, a create action per zero result row, and an analytics setting with its exact stored fields.
- **Repo placement:** `packages/core/src/search/stats.ts` (new), handler `apps/web/src/server/handlers/search/stats/route.ts` (new), page `apps/web/app/settings/search-analytics/page.tsx` (new), tests `packages/core/tests/search-stats.test.ts` (new).
- **Dependencies:** PGS-200, PGS-205, PGS-120.
- **Acceptance:**
  - [ ] The report has no user identifiers and states the 90 day window.
  - [ ] Analytics are off by default and the stored fields are listed.
  - [ ] Turning analytics off deletes rows within one minute.
  - [ ] A query matching only restricted pages is not reported as zero result.
- **Test plan:** aggregation test with 5 queries and 3 variants; off by default test; deletion test; restricted match test.
- **Sources:** our design; privacy rules are ours and are not modeled on a vendor page.
- **Baseline:** [ ] no search analytics exist.
- **Arabic and RTL:** Normalized queries keep their own direction in the report, counts use the interface numerals, and the setting text follows the interface language.
