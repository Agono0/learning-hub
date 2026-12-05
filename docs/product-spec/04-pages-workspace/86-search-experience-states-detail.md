# 04.86 State and error detail for live search, filters, result rows and search history

Per state and per error detail that deepens PGS-200, PGS-201, PGS-202 and PGS-203. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-08-search.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-200 to 203 give the main rules; abort, URL, highlight and history storage states are not written out.

### PGS-1000 [ ] Request lifecycle

- **Parent / sub-features:** deepens PGS-200. Children .1 rules, .2 states, .3 errors.
- **What it does:** The debounce is 150 ms and an in flight request is aborted when a newer one starts, per PGS-200 rule 1.
- **Rules and edge cases:**
  1. The debounce is 150 ms and an in flight request is aborted when a newer one starts, per PGS-200 rule 1.
  2. A response for an aborted request is dropped even if it arrives later.
  3. A one character query is not searched and the panel says a second character is needed, per rule 6.
  4. A query over 500 characters is cut for the request and the field keeps the full text with a note, per rule 7.
  5. A request in flight shows a working marker after 300 ms as a proposal.
  6. A query of spaces only is treated as empty.
  7. The request carries the filters and the workspace id.
  8. A cancelled request leaves the previous results visible.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/request.ts` (new).
- **Dependencies:** PGS-200
- **Acceptance:**
  - [ ] Newer wins.
  - [ ] One character not searched.
  - [ ] Long query cut with note.
- **Test plan:** request tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1001 [ ] Empty, no results and error

- **Parent / sub-features:** deepens PGS-200. Children .1 rules, .2 states, .3 errors.
- **What it does:** The empty query shows recent queries and pages and says they are per device, per PGS-200 rule 2.
- **Rules and edge cases:**
  1. The empty query shows recent queries and pages and says they are per device, per PGS-200 rule 2.
  2. No results names the query and offers three causes with one action each, per rule 3.
  3. A match over the cap says showing the first 200 of many and offers filters ranked by how much they cut, per rule 4.
  4. An error keeps the query, shows the reason and retry and never reads as no results, per rule 5.
  5. The result count is announced politely once per burst of keystrokes, per rule 8.
  6. A retry after an error runs the same query once.
  7. The cap number is a labeled proposal.
  8. Each state has its own text and none is blank.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/states.ts` (new).
- **Dependencies:** PGS-200
- **Acceptance:**
  - [ ] Error not empty.
  - [ ] Cap message with filters.
  - [ ] One announcement per burst.
- **Test plan:** state tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1002 [ ] Counts and kind filters

- **Parent / sub-features:** deepens PGS-201. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every option shows its result count before applying and a zero option is greyed with a zero, per PGS-201 rule 1.
- **Rules and edge cases:**
  1. Every option shows its result count before applying and a zero option is greyed with a zero, per PGS-201 rule 1.
  2. Kind filters are the 17 kinds in search-kinds.ts grouped as content, learning and system and a group toggles as a whole, per rule 2.
  3. A filter that leaves zero results shows no results naming the filter as cause, per rule 8.
  4. Counts are computed on the current query and filters.
  5. A count that fails to load shows a dash and the filter still works.
  6. A group toggle shows a mixed state when partly on.
  7. Counts update within one second of a change.
  8. Counts never include unreadable pages.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/facets.ts` (new).
- **Dependencies:** PGS-201
- **Acceptance:**
  - [ ] Counts before apply.
  - [ ] Zero greyed not hidden.
  - [ ] Cause named.
- **Test plan:** facet tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1003 [ ] Tags, properties, dates and URL

- **Parent / sub-features:** deepens PGS-201. Children .1 rules, .2 states, .3 errors.
- **What it does:** A tag filter accepts several tags with a visible text any or all switch, per PGS-201 rule 3.
- **Rules and edge cases:**
  1. A tag filter accepts several tags with a visible text any or all switch, per PGS-201 rule 3.
  2. A property filter offers only properties in the result set with a value editor matching the type, per rule 4.
  3. A date range filters on modified by default with a visible switch to created and the chip names the field, per rule 5.
  4. Filters serialize to the URL in a stable order and an unknown filter is reported in a banner and ignored, per rule 6.
  5. Clearing all filters keeps the query and each chip removes alone, per rule 7.
  6. A date range with end before start is refused with the example.
  7. A property filter for a deleted property is dropped with a note.
  8. A URL over 2,000 characters falls back to a saved filter id.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/filter-url.ts` (new).
- **Dependencies:** PGS-201
- **Acceptance:**
  - [ ] Stable URL order.
  - [ ] Unknown ignored with banner.
  - [ ] Chips removed alone.
- **Test plan:** filter url tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1004 [ ] Snippets and highlighting

- **Parent / sub-features:** deepens PGS-202. Children .1 rules, .2 states, .3 errors.
- **What it does:** The snippet is the matched line trimmed to 160 characters around the first match with each term marked, per PGS-202 rule 1.
- **Rules and edge cases:**
  1. The snippet is the matched line trimmed to 160 characters around the first match with each term marked, per PGS-202 rule 1.
  2. Highlighting matches what the search matched including a folded Arabic form, per rule 2.
  3. A snippet never cuts inside a word in Arabic and cuts at a grapheme boundary, per rule 8.
  4. A match inside code is marked in a monospace span.
  5. A match in a title with no body shows the title only.
  6. The mark is more than color for forced colors mode.
  7. A line with no readable text shows the page description.
  8. A very long single line is cut with an ellipsis at both ends.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/snippet.ts` (new).
- **Dependencies:** PGS-202
- **Acceptance:**
  - [ ] 160 characters.
  - [ ] Folded Arabic marked.
  - [ ] Grapheme cut.
- **Test plan:** snippet tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1005 [ ] Grouping, open and access

- **Parent / sub-features:** deepens PGS-202. Children .1 rules, .2 states, .3 errors.
- **What it does:** Grouping shows each kind with its count and first five rows and a group expands in place keeping scroll, per PGS-202 rule 3.
- **Rules and edge cases:**
  1. Grouping shows each kind with its count and first five rows and a group expands in place keeping scroll, per PGS-202 rule 3.
  2. The ungrouped list ranks across kinds with a kind label and the choice is per device, per rule 4.
  3. A row action opens the page at the matched block and marks it briefly, per rule 5.
  4. A row for an unreadable page never appears and a trashed page appears only with the trash filter and a trashed label, per rule 6.
  5. A row name is title, kind and match count, per rule 7.
  6. An expand in one group does not reset another.
  7. A matched block that was deleted opens the page top with a note.
  8. Reduced motion marks the block with an outline.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/rows.ts` (new).
- **Dependencies:** PGS-202
- **Acceptance:**
  - [ ] Expand keeps scroll.
  - [ ] Opens at block.
  - [ ] Trash only with filter.
- **Test plan:** row tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1006 [ ] Stored history rules

- **Parent / sub-features:** deepens PGS-203. Children .1 rules, .2 states, .3 errors.
- **What it does:** Recent queries are per device, capped at 20, deduplicated case insensitively with the oldest dropped, per PGS-203 rule 1.
- **Rules and edge cases:**
  1. Recent queries are per device, capped at 20, deduplicated case insensitively with the oldest dropped, per PGS-203 rule 1.
  2. A query is stored only when it returned at least one result, per rule 6.
  3. History is not sent to the server and the event carries length and result count only, per rule 7.
  4. A storage failure gives an empty history and never an error.
  5. A query is stored after the user stops typing for a second and leaves the field or opens a result as a proposal.
  6. Clearing asks once and clears only the device, per rule 5.
  7. Sign out clears the history of the device.
  8. A stored query is shown as typed.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/search-history.ts` (new).
- **Dependencies:** PGS-203
- **Acceptance:**
  - [ ] Cap 20.
  - [ ] Zero result not stored.
  - [ ] Server gets no text.
- **Test plan:** history tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1007 [ ] Suggestions

- **Parent / sub-features:** deepens PGS-203. Children .1 rules, .2 states, .3 errors.
- **What it does:** The list shows at most 8 items with recent queries first then titles matching the typed prefix, per PGS-203 rule 2.
- **Rules and edge cases:**
  1. The list shows at most 8 items with recent queries first then titles matching the typed prefix, per PGS-203 rule 2.
  2. Suggestions never include unreadable pages or queries run only in another workspace, per rule 3.
  3. Selecting a suggestion fills the field without running until confirmed, per rule 4.
  4. A prefix with no matches shows no list and no empty box.
  5. Arrow keys move through suggestions and Escape closes them.
  6. Title matching ignores Arabic diacritics.
  7. A suggestion for a trashed page is not offered.
  8. The list is announced as N suggestions once.
- **Data:** none new.
- **API and events:** suggest endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/suggest.ts` (new).
- **Dependencies:** PGS-203
- **Acceptance:**
  - [ ] At most 8.
  - [ ] Fill without run.
  - [ ] Access limited.
- **Test plan:** suggest tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
