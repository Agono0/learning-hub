# 06.33 Page designer: search results and filters

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/design-tokens/index.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-3300 What a search result shows

- **Parent / sub-features:** child of DSG-1900, children DSG-3300.1 (fields), DSG-3300.2 (match), DSG-3300.3 (limits)
- **What it does:** Shows enough in each result to tell two similar pages apart, with the matched words visible so a result never looks unrelated.
- **Rules and edge cases:**
  - 1. A result shows the page title, the location path, the last edited time and a snippet with the match highlighted.
  - 2. The snippet is taken around the first match in the block that matched, and the block's title is named.
  - 3. A result never shows content from a block the reader cannot read; if the match was in such a block, the result is omitted rather than shown with a gap.
  - 4. Matching is word prefix on title and content, with no fuzzy expansion that could surface a different page.
  - 5. A title match ranks above a content match, and both above a match in a comment.
  - 6. Arabic search folds letter variants and diacritics so a query without them finds a title written with them.
  - 7. The result list states how many results there are and whether the count is exact or capped.
- **Data:** search index over title, content, block titles and comments.
- **API and events:** search query.
- **UI:** a result row with title, path, time and snippet.
- **Repo placement:** workspace search.
- **Dependencies:** DSG-1900.
- **Acceptance:**
  - [ ] Four fields per result plus a snippet.
  - [ ] Unreadable matches omitted, not blanked.
  - [ ] Title above content above comment.
  - [ ] Count stated as exact or capped.
- **Test plan:** integration (query each field kind), permission test (match inside a restricted block), unit (ranking order).
- **Sources:** our design.
- **Baseline:** `[ ]` no search result shape.
- **Arabic and RTL:** Snippets keep their own direction; the path mirrors; times locale formatted.

### DSG-3301 Filters over search results

- **Parent / sub-features:** child of DSG-3300, children DSG-3301.1 (kinds), DSG-3301.2 (counts), DSG-3301.3 (limits)
- **What it does:** Lets a user narrow results by things the workspace actually records, with counts that respect the other filters in play.
- **Rules and edge cases:**
  - 1. Filters are: location, last edited window, editor, block type present, and page language.
  - 2. Every filter value comes from what the reader can access, so a filter never offers a location they cannot open.
  - 3. Each value shows the number of results it would produce given the other active filters.
  - 4. Filters combine as AND, and applied filters appear as removable chips in one line.
  - 5. A combination with no results names the single filter to relax and the count it would produce.
  - 6. Filters are reflected in the URL so a narrowed view can be shared with someone who has access.
  - 7. Clearing filters returns to the unfiltered query results, not to an empty search.
- **Data:** filter values and counts.
- **API and events:** none.
- **UI:** a filter panel with counts and chips.
- **Repo placement:** workspace search.
- **Dependencies:** DSG-3300.
- **Acceptance:**
  - [ ] Five filter kinds.
  - [ ] Counts respect active filters.
  - [ ] Empty combination names the filter to relax.
  - [ ] Filters in the URL.
- **Test plan:** integration (each filter and a combination), permission test (filter values limited to access).
- **Sources:** our design.
- **Baseline:** `[ ]` no search filters.
- **Arabic and RTL:** Filter labels translated; language values are written in their own script.

### DSG-3302 Sorting and grouping results

- **Parent / sub-features:** child of DSG-3300, children DSG-3302.1 (orders), DSG-3302.2 (groups), DSG-3302.3 (limits)
- **What it does:** Offers a few plain orders and one grouping, so a long result list can be read by place rather than as a flat list.
- **Rules and edge cases:**
  - 1. Orders are: relevance, last edited newest first, and title alphabetical in the page language's collation.
  - 2. Grouping by location puts results under their parent page or folder, with a count per group.
  - 3. The chosen order is remembered per device and stated above the list.
  - 4. Relevance never uses popularity, click counts or another person's behaviour (MKT-2205 rules applied locally).
  - 5. Alphabetical order uses the language's own collation, not a byte comparison, so Arabic titles sort as Arabic readers expect.
  - 6. A group with no visible results is not shown, rather than shown empty.
  - 7. Changing order never changes the query or the filters.
- **Data:** order preference per device.
- **API and events:** none.
- **UI:** an order selector and a group toggle.
- **Repo placement:** workspace search.
- **Dependencies:** DSG-3300, DSG-3301.
- **Acceptance:**
  - [ ] Three orders plus one grouping.
  - [ ] Order stated above the list.
  - [ ] Language aware collation.
  - [ ] Order change keeps query and filters.
- **Test plan:** unit (collation for Arabic titles), UI (order persistence).
- **Sources:** our design.
- **Baseline:** `[ ]` no sorting or grouping.
- **Arabic and RTL:** Alphabetical order uses Arabic collation; the group list mirrors.

### DSG-3303 Searching inside one page or one location

- **Parent / sub-features:** child of DSG-3300, children DSG-3303.1 (scope), DSG-3303.2 (switch), DSG-3303.3 (limits)
- **What it does:** Lets a user keep a search inside the page or location they are looking at, and widen it deliberately instead of by accident.
- **Rules and edge cases:**
  - 1. The search field offers two scopes: this location, or the whole workspace, with the current scope shown as a word.
  - 2. The default scope is the current location when the user opened search from inside one.
  - 3. Widening the scope keeps the query and reports the larger count, without losing the narrower result list.
  - 4. Searching inside one page finds matches in that page's blocks and its comments only.
  - 5. A location scope includes child pages, and the count line says that it does.
  - 6. Switching scope never runs a query the user did not type; it re runs the same query in the new scope.
  - 7. The scope is not remembered across sessions, so a search never silently stays narrowed.
- **Data:** scope per search.
- **API and events:** none.
- **UI:** a scope control next to the search field.
- **Repo placement:** workspace search.
- **Dependencies:** DSG-3300.
- **Acceptance:**
  - [ ] Two scopes with the current one stated.
  - [ ] Default to the current location.
  - [ ] Widening keeps the query.
  - [ ] Scope not remembered across sessions.
- **Test plan:** UI (switch scope both ways), integration (page scope excludes other pages).
- **Sources:** our design.
- **Baseline:** `[ ]` no scope control.
- **Arabic and RTL:** Scope labels translated; the control mirrors.

### DSG-3304 Search on a slow connection and offline

- **Parent / sub-features:** child of DSG-3300, children DSG-3304.1 (offline), DSG-3304.2 (staleness), DSG-3304.3 (limits)
- **What it does:** Keeps search usable when the network is slow or off, using what the device already holds and saying so.
- **Rules and edge cases:**
  - 1. Offline search runs over cached page content only, and the count line says the results are from the cache.
  - 2. The cache date is shown when it is older than a day.
  - 3. A query that returns nothing offline shows a line offering to search again when back online, rather than an empty state that looks like no matches exist.
  - 4. On a slow connection the first 20 results are shown as soon as they arrive, with a loading line for the rest.
  - 5. Search never blocks typing; the query is re run after a short pause, not on every keystroke.
  - 6. Results from the cache are never merged with live results in a way that hides which is which.
  - 7. The offline search covers only pages the device has opened before, and says that plainly.
- **Data:** cached content, cache dates.
- **API and events:** none.
- **UI:** a cache note and a partial results loading line.
- **Repo placement:** workspace search, offline cache.
- **Dependencies:** DSG-3300, DSG-2300.
- **Acceptance:**
  - [ ] Offline search over cache with a note.
  - [ ] Cache date shown past a day.
  - [ ] No results offers a retry when online.
  - [ ] Cache and live results never silently merged.
- **Test plan:** offline test (search cached and uncached pages), performance test (slow connection).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline search.
- **Arabic and RTL:** Notes translated; cache dates locale formatted.

### DSG-3305 Saved searches

- **Parent / sub-features:** child of DSG-3300, children DSG-3305.1 (save), DSG-3305.2 (share), DSG-3305.3 (limits)
- **What it does:** Lets a user keep a query with its filters and reopen it, and share it as a link rather than as a saved item in someone else's list.
- **Rules and edge cases:**
  - 1. A saved search stores the query, the filters, the order and the scope.
  - 2. Up to 20 saved searches per person, listed in the search panel, and saving a 21st requires removing one.
  - 3. A saved search is personal and never appears in anyone else's list.
  - 4. Sharing is by URL, and the recipient's results depend on their own access, which the link states.
  - 5. Opening a saved search re runs the query against current content, so results change as pages change.
  - 6. A saved search whose location no longer exists opens with that filter removed and says so once.
  - 7. Deleting a saved search asks once and does not affect anyone who has the URL.
- **Data:** saved search records per person.
- **API and events:** none.
- **UI:** a saved searches list.
- **Repo placement:** workspace search.
- **Dependencies:** DSG-3300, DSG-3301.
- **Acceptance:**
  - [ ] Four things stored.
  - [ ] 20 per person, personal only.
  - [ ] Shared by URL with access stated.
  - [ ] Missing location filter dropped with a note.
- **Test plan:** integration (save, reopen, share), unit (cap and missing location).
- **Sources:** our design.
- **Baseline:** `[ ]` no saved searches.
- **Arabic and RTL:** Saved names are user text and keep their direction; labels translated.

### DSG-3306 What search does not index

- **Parent / sub-features:** child of DSG-3300, children DSG-3306.1 (excluded), DSG-3306.2 (privacy), DSG-3306.3 (review)
- **What it does:** States what search never reads, so nobody assumes a page's private parts are findable or that their writing is being indexed.
- **Rules and edge cases:**
  - 1. Search does not index page history, block anchors, guest link records, permission settings or trash contents.
  - 2. It does not index content from a block the searcher cannot read, even as a hidden match (DSG-3300 rule 3).
  - 3. It does not index a page marked not searchable by its owner, and the setting is visible in page properties.
  - 4. It does not index draft content that has never been saved to the server.
  - 5. Search queries are not stored per person and no query history is kept on the device beyond the current session.
  - 6. The help text names the exclusions in one short list.
  - 7. A test asserts the index writer receives no history or permission fields.
- **Data:** index field list.
- **API and events:** none.
- **UI:** a short help list in the search panel.
- **Repo placement:** search index, strings file.
- **Dependencies:** DSG-3300, DSG-2000.
- **Acceptance:**
  - [ ] Five exclusions named.
  - [ ] Not searchable setting respected.
  - [ ] No query history kept.
  - [ ] Index writer test enforces the field list.
- **Test plan:** unit (index field test), integration (mark a page not searchable), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no index field rules.
- **Arabic and RTL:** The help list is translated; page titles keep their own direction.
