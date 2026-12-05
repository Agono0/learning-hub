# 04.88 State and error detail for search offline and denied states, result links and export, search accessibility and analytics

**Status:** reachable - `packages/core/src/search/export.ts` exists and the import graph reaches it; `packages/core/tests/search-export.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens PGS-208, PGS-209, PGS-210 and PGS-211. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-08-search.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-208 to 211 give the main rules; offline replace, link trimming, announcement and deletion states are not written out.

### PGS-1020 [ ] Empty and denied states

- **Parent / sub-features:** deepens PGS-208. Children .1 rules, .2 states, .3 errors.
- **What it does:** An empty workspace shows a search panel with no recent items and a line about what will be searchable and no spinner, per PGS-208 rule 1.
- **Rules and edge cases:**
  1. An empty workspace shows a search panel with no recent items and a line about what will be searchable and no spinner, per PGS-208 rule 1.
  2. A denied scope shows which scope was refused and the allowed ones and never falls back silently, per rule 2.
  3. A denied row for a page lost during the session shows a removed state on that row only, per rule 7.
  4. The removed row keeps its place and cannot be opened.
  5. A denied scope request is logged without the query text.
  6. The allowed scopes are buttons.
  7. An empty workspace state clears when the first page is indexed.
  8. Denied text names the scope in words.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/denied.ts` (new).
- **Dependencies:** PGS-208
- **Acceptance:**
  - [ ] No silent fallback.
  - [ ] Row only removed.
  - [ ] No spinner on empty.
- **Test plan:** denied tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1021 [ ] Offline search states

- **Parent / sub-features:** deepens PGS-208. Children .1 rules, .2 states, .3 errors.
- **What it does:** Offline search covers local pages and says so with the count searched and the count not searchable, per PGS-208 rule 3.
- **Rules and edge cases:**
  1. Offline search covers local pages and says so with the count searched and the count not searchable, per PGS-208 rule 3.
  2. An offline query with no match offers a one line retry on reconnect, per rule 4.
  3. An offline start completed online replaces the local set and never appends, per rule 5.
  4. A stale local index states the time of its last update, per rule 6.
  5. The count not searchable is a number and not a word.
  6. Going online mid query cancels the local run.
  7. A retry on reconnect runs once.
  8. The offline line is text with an icon.
- **Data:** none new.
- **API and events:** search endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/offline.ts` (new).
- **Dependencies:** PGS-208
- **Acceptance:**
  - [ ] Replace not append.
  - [ ] Counts shown.
  - [ ] Last update time.
- **Test plan:** offline tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1022 [ ] Result link rules

- **Parent / sub-features:** deepens PGS-209. Children .1 rules, .2 states, .3 errors.
- **What it does:** The link encodes query, filters, sort and scope and opening it re-runs the search for the recipient, per PGS-209 rule 1.
- **Rules and edge cases:**
  1. The link encodes query, filters, sort and scope and opening it re-runs the search for the recipient, per PGS-209 rule 1.
  2. A link never contains page ids or rows, per rule 2.
  3. A link over 2,000 characters drops sort then filters and says what was dropped, per rule 3.
  4. A link opened without scope access shows the denied state naming the scope, per rule 6.
  5. The share dialog says in one line that a result link grants no access, per rule 7.
  6. A link with an unknown key reports and ignores it.
  7. A link is created without a server call.
  8. Copying a link is announced.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/result-link.ts` (new).
- **Dependencies:** PGS-209
- **Acceptance:**
  - [ ] No ids in link.
  - [ ] Drop order stated.
  - [ ] Denied names scope.
- **Test plan:** link tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1023 [ ] Export rules

- **Parent / sub-features:** deepens PGS-209. Children .1 rules, .2 states, .3 errors.
- **What it does:** The export lists title, kind, path, last modified and link as CSV or Markdown with scope and access limits in a header, per PGS-209 rule 4.
- **Rules and edge cases:**
  1. The export lists title, kind, path, last modified and link as CSV or Markdown with scope and access limits in a header, per PGS-209 rule 4.
  2. An export over 1,000 rows asks for confirmation with the count and streams, per rule 5.
  3. A cancelled export leaves no file.
  4. A title starting with a formula character is escaped.
  5. Rows the viewer cannot read are omitted and the header says the list is access limited.
  6. The file name carries the scope and date.
  7. An export failure midway removes the partial file.
  8. The row count in the header matches the rows.
- **Data:** none new.
- **API and events:** export endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/export.ts` (new).
- **Dependencies:** PGS-209
- **Acceptance:**
  - [ ] Header states scope.
  - [ ] Confirm over 1,000.
  - [ ] Cancel leaves no file.
- **Test plan:** export tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1024 [ ] Combobox, list and live regions

- **Parent / sub-features:** deepens PGS-210. Children .1 rules, .2 states, .3 errors.
- **What it does:** The field is a combobox with aria-expanded, aria-controls and an active descendant announced on change, per PGS-210 rule 1.
- **Rules and edge cases:**
  1. The field is a combobox with aria-expanded, aria-controls and an active descendant announced on change, per PGS-210 rule 1.
  2. The list is a list of links with a heading per group carrying its count, per rule 2.
  3. The count is announced once per query politely and a query in flight is announced as busy, per rule 3.
  4. Sort changes announce the new order once, per rule 8.
  5. Focus stays in the field while arrows move the active option.
  6. An empty result announces no results once.
  7. A group heading is a real heading level.
  8. Announcements are not repeated on focus return.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/a11y.ts` (new).
- **Dependencies:** PGS-210
- **Acceptance:**
  - [ ] Busy announced.
  - [ ] Count once per query.
  - [ ] Group heading with count.
- **Test plan:** a11y tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1025 [ ] Filters, direction, marks and zoom

- **Parent / sub-features:** deepens PGS-210. Children .1 rules, .2 states, .3 errors.
- **What it does:** Filter chips are buttons with remove in the name and the panel is a labelled group with clear all, per PGS-210 rule 4.
- **Rules and edge cases:**
  1. Filter chips are buttons with remove in the name and the panel is a labelled group with clear all, per PGS-210 rule 4.
  2. The field isolates its direction, results keep theirs and an Arabic snippet ends at a grapheme boundary, per rule 5.
  3. Marks are mark elements visible in both directions, per rule 6.
  4. At 200 percent zoom the rail becomes a sheet and rows wrap, per rule 7.
  5. The sort control is a labelled select with the value in its name, per rule 8.
  6. The sheet traps focus and returns it.
  7. Forced colors keeps marks distinct by outline.
  8. A chip name includes the filter field.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/search/a11y-filters.ts` (new).
- **Dependencies:** PGS-210
- **Acceptance:**
  - [ ] Chip remove in name.
  - [ ] Mark elements.
  - [ ] Sheet at 200 percent.
- **Test plan:** filter a11y tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1026 [ ] Analytics collection

- **Parent / sub-features:** deepens PGS-211. Children .1 rules, .2 states, .3 errors.
- **What it does:** Only zero result queries and the top 50 by count are reported with counts and no user identifiers, per PGS-211 rule 1.
- **Rules and edge cases:**
  1. Only zero result queries and the top 50 by count are reported with counts and no user identifiers, per PGS-211 rule 1.
  2. A query is normalized by trim, case fold and Arabic folding and the report shows the form and variant count, per rule 2.
  3. Analytics are off by default and the setting states what is stored, per rule 3.
  4. A query matching only unreadable pages is not reported as zero result, per rule 7.
  5. A stored row has no user id and no timestamp finer than a day.
  6. A query over 200 characters is not stored.
  7. A query containing an email address pattern is not stored as a proposal.
  8. The setting text lists the stored fields.
- **Data:** none new.
- **API and events:** analytics endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/analytics.ts` (new).
- **Dependencies:** PGS-211
- **Acceptance:**
  - [ ] Off by default.
  - [ ] No user ids.
  - [ ] No leak through zero results.
- **Test plan:** analytics tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1027 [ ] Visibility, deletion and window

- **Parent / sub-features:** deepens PGS-211. Children .1 rules, .2 states, .3 errors.
- **What it does:** A member sees that analytics are on and only the owner can change it, per PGS-211 rule 4.
- **Rules and edge cases:**
  1. A member sees that analytics are on and only the owner can change it, per PGS-211 rule 4.
  2. Turning off deletes stored rows within one minute and the page says the history is gone, per rule 5.
  3. A zero result row offers create page with the query as title, per rule 6.
  4. The report is limited to 90 days and states the window, per rule 8.
  5. A delete that fails retries and the setting shows pending deletion.
  6. The window label is text.
  7. Turning on again starts an empty history.
  8. A create from a row uses the normalized form only when the user accepts it.
- **Data:** none new.
- **API and events:** analytics endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/analytics-control.ts` (new).
- **Dependencies:** PGS-211
- **Acceptance:**
  - [ ] Owner only change.
  - [ ] Gone not zeros.
  - [ ] 90 day window stated.
- **Test plan:** control tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
