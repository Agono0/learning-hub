# 06.19 Page designer: searching the whole workspace

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the pages area (page list and page tree as described in DSG-001) and `apps/web/src/components/dashboard/widgets.tsx`. This entry covers searching page content across the workspace, which is different from the designer's own search (DSG-1300) and from find inside one page (DSG-1602). Everything below is our design unless a Sources line says otherwise.

### DSG-1900 What workspace search covers

- **Parent / sub-features:** child of DSG-001, children DSG-1900.1 (scope), DSG-1900.2 (fields), DSG-1900.3 (exclusions)
- **What it does:** One search finds pages by title, body text, block type, property value and comment, across every space the user can read.
- **Rules and edge cases:**
  - 1. Searched: page titles, block text, block types, property values, comments and template names.
  - 2. Not searched: layout settings, theme tokens, session notes, journal entries and anything the user cannot read.
  - 3. Results are limited to spaces the user can read, enforced on the server, not filtered in the browser.
  - 4. A result shows the page title, the space, a snippet with the match highlighted and the block type.
  - 5. Deleted pages are excluded immediately; trashed pages appear only when the user filters to trash.
  - 6. Search covers at most the most recent 10 000 blocks per user, and says so when the limit is reached.
  - 7. The search index is local to the device plus the server index, so offline search works over cached content.
- **Data:** search index rows with page id, block id, text and space id.
- **API and events:** events `search.performed` with result count only.
- **UI:** a search screen with grouped results and filters.
- **Repo placement:** search route on the worker, local index in the web app.
- **Dependencies:** DSG-001, PRM-003.
- **Acceptance:**
  - [ ] Permissions enforced server side.
  - [ ] Trash excluded by default.
  - [ ] Limit stated when reached.
  - [ ] Offline search works over cache.
- **Test plan:** handler (permission matrix), UI (snippet highlighting), manual script (offline search).
- **Sources:** our design.
- **Baseline:** `[ ]` no workspace search.
- **Arabic and RTL:** Arabic search normalizes diacritics and alef and yeh variants; snippets mirror and highlights follow the text direction.

### DSG-1901 Result ranking

- **Parent / sub-features:** child of DSG-1900, children DSG-1901.1 (signals), DSG-1901.2 (recency), DSG-1901.3 (explanation)
- **What it does:** Results rank by title match first, then body match quality, then recency, with a one line explanation available per result.
- **Rules and edge cases:**
  - 1. Signals in order: exact title match, title prefix, title substring, body match with the number of matches, then recency.
  - 2. Recency breaks ties only, so an old page with a strong match outranks a new page with a weak one.
  - 3. The explanation is available on request and states the reason in a few words.
  - 4. Ranking never uses click history, so popular pages do not dominate.
  - 5. A page the user edited in the last hour gets a small recency boost, capped so it cannot outrank a title match.
  - 6. Results from the current space rank above other spaces when match quality is equal.
  - 7. The rank function is deterministic and covered by fixtures.
- **Data:** none beyond the index.
- **API and events:** none.
- **UI:** an explanation toggle per result.
- **Repo placement:** search ranking module.
- **Dependencies:** DSG-1900.
- **Acceptance:**
  - [ ] Title matches always first.
  - [ ] No click history signal.
  - [ ] Recency capped.
  - [ ] Deterministic with fixtures.
- **Test plan:** unit (ranking fixtures), UI (explanation text).
- **Sources:** our design.
- **Baseline:** `[ ]` no ranking.
- **Arabic and RTL:** Ranking is script neutral; explanation text is translated.

### DSG-1902 Search filters

- **Parent / sub-features:** child of DSG-1901, children DSG-1902.1 (filters), DSG-1902.2 (combine), DSG-1902.3 (state)
- **What it does:** Results can be filtered by space, page, block type, property value, last edited date and author, combined with AND.
- **Rules and edge cases:**
  - 1. Filters available: space, page, block type, property name and value, edited within (7, 30, 90 days), author.
  - 2. Each filter shows a count for the current query so a user does not apply an empty filter.
  - 3. The filter set lives in the URL so a search can be bookmarked and shared inside the workspace.
  - 4. Clearing filters keeps the query and the sort.
  - 5. A filter referencing a deleted page is dropped when the URL is opened, with a one line note.
  - 6. Filters never widen access; a filter on a space the user cannot read returns nothing.
  - 7. The active filter count is shown on the filter button.
- **Data:** filter state in the URL.
- **API and events:** none.
- **UI:** a filter bar with counts and removable chips.
- **Repo placement:** search screen.
- **Dependencies:** DSG-1901, DSG-1301.
- **Acceptance:**
  - [ ] Counts per filter.
  - [ ] URL round trip.
  - [ ] Deleted reference handled.
  - [ ] No access widening.
- **Test plan:** UI (combine filters, reload from URL), handler (filtered query on an unreadable space).
- **Sources:** our design.
- **Baseline:** `[ ]` no search filters.
- **Arabic and RTL:** Chips mirror; dates use the locale calendar.

### DSG-1903 Search across blocks of a type

- **Parent / sub-features:** child of DSG-1902, children DSG-1903.1 (type search), DSG-1903.2 (properties), DSG-1903.3 (empty)
- **What it does:** A user can ask for all blocks of a type, optionally matching a property value, without any text query.
- **Rules and edge cases:**
  - 1. A type filter with an empty query lists blocks of that type, capped at 200 results with a count of the total.
  - 2. Property matching supports equals, contains, is empty and is not empty.
  - 3. Property values are matched with the type's own semantics: dates compare as dates, numbers as numbers, text as text.
  - 4. A type search never returns blocks from templates unless the user includes templates.
  - 5. An empty result shows the filter set and a clear action.
  - 6. Type searches are cached for 60 seconds because they are often repeated.
  - 7. Results are ordered by page then position, so the list reads like the pages do.
- **Data:** none beyond the index.
- **API and events:** none.
- **UI:** a type filter chip with property conditions.
- **Repo placement:** search module.
- **Dependencies:** DSG-1902.
- **Acceptance:**
  - [ ] 200 result cap with a total count.
  - [ ] Typed comparisons.
  - [ ] Templates excluded by default.
  - [ ] Ordered by page then position.
- **Test plan:** unit (typed comparison), UI (empty result), handler (cap).
- **Sources:** our design.
- **Baseline:** `[ ]` no type search.
- **Arabic and RTL:** Text comparisons are case and diacritic insensitive for Arabic; the list mirrors.

### DSG-1904 Search and the trash

- **Parent / sub-features:** child of DSG-1900, children DSG-1904.1 (trash), DSG-1904.2 (restore), DSG-1904.3 (retention)
- **What it does:** Trashed pages are searchable only when the user asks, and a result from the trash can be restored in place.
- **Rules and edge cases:**
  - 1. Trash results are excluded by default and included only with an explicit filter.
  - 2. A trash result is labelled with when it was trashed and who trashed it.
  - 3. Restoring from a result puts the page back in its original place if that place still exists, else at the space root with a note.
  - 4. Trashed pages are kept for 30 days, then deleted; the search index drops them at that point.
  - 5. Restoring is available to the page owner and space admins only.
  - 6. A restored page re-enters the index within 60 seconds.
  - 7. Searching the trash never shows pages from other spaces the user cannot read, even if they were trashed by someone else.
- **Data:** trash state with timestamps.
- **API and events:** events `page.restored`.
- **UI:** a trash filter and a restore action on the result.
- **Repo placement:** search screen, pages module.
- **Dependencies:** DSG-1900, PRM-003.
- **Acceptance:**
  - [ ] Excluded by default.
  - [ ] Original place restored when possible.
  - [ ] 30 day retention.
  - [ ] Permissions respected in trash.
- **Test plan:** handler (restore paths, retention job), UI (trash filter).
- **Sources:** our design.
- **Baseline:** `[ ]` no trash search.
- **Arabic and RTL:** Labels are translated; timestamps use the locale calendar.

### DSG-1905 Saving a search

- **Parent / sub-features:** child of DSG-1902, children DSG-1905.1 (save), DSG-1905.2 (reopen), DSG-1905.3 (limits)
- **What it does:** A query plus filters can be saved as a named search and reopened later, or turned into a block that lists its results.
- **Rules and edge cases:**
  - 1. A saved search stores the query, filters and sort, never results.
  - 2. Saved searches appear in the search screen and in a compact list on the pages home.
  - 3. A saved search can be added to a page as a block that shows the current results, refreshed on open.
  - 4. At most 20 saved searches per user.
  - 5. A saved search referencing a deleted page or space drops that filter with a note on open.
  - 6. Sharing a saved search uses the same rules as sharing a view (DSG-1302) and never widens page access.
  - 7. The block form of a saved search shows the result count and the last run time.
- **Data:** saved search documents.
- **API and events:** events `search.saved`.
- **UI:** a save action, a saved list and a block type.
- **Repo placement:** search module, page blocks.
- **Dependencies:** DSG-1902, DSG-1302.
- **Acceptance:**
  - [ ] No results stored.
  - [ ] Block refreshes on open.
  - [ ] Deleted references handled.
  - [ ] No access widening.
- **Test plan:** UI (save, add block, reopen), handler (permissions in a shared saved search).
- **Sources:** our design.
- **Baseline:** `[ ]` no saved searches.
- **Arabic and RTL:** Names keep their own direction; the list mirrors.

### DSG-1906 Search quality checks

- **Parent / sub-features:** child of DSG-1901, children DSG-1906.1 (fixtures), DSG-1906.2 (metrics), DSG-1906.3 (regression)
- **What it does:** A fixed set of queries with expected top results guards search quality, so a ranking change cannot quietly make search worse.
- **Rules and edge cases:**
  - 1. The fixture set has at least 40 queries covering Arabic and English, exact titles, partial words, property values and block types.
  - 2. Each fixture names the expected page in the top 3, not an exact order, so small ranking changes do not break it.
  - 3. A change that moves an expected page out of the top 3 fails the check.
  - 4. Metrics recorded per run: top 3 hit rate and median query time.
  - 5. Query time target is under 150 ms for the local index and under 400 ms for the server index.
  - 6. The fixtures run against a seeded dataset in the repo, not production data.
  - 7. The results of each run are stored with the commit id.
- **Data:** fixtures and run results.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** search test fixtures, check script.
- **Dependencies:** DSG-1901.
- **Acceptance:**
  - [ ] 40 fixtures including Arabic.
  - [ ] Top 3 expectation.
  - [ ] Time targets enforced.
  - [ ] Runs against seeded data only.
- **Test plan:** unit (fixtures), performance (query timing).
- **Sources:** our design.
- **Baseline:** `[ ]` no search fixtures.
- **Arabic and RTL:** At least half the fixtures are Arabic, including diacritic and alef variant cases.
