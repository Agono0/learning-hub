# 16.84 Command palette recents

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the device local recent searches in the command palette, grounded in `apps/web/src/lib/recent-searches.ts`, `apps/web/src/components/CommandPalette.tsx` and `apps/web/tests/search-palette.test.ts` (read).

### RCN-001 Recent searches store

- **Parent / sub-features:** RCN-000 command palette recents. Children RCN-002, RCN-003.
- **What it does:** The palette remembers the last few queries on this device only.
- **Rules and edge cases:**
  1. Verified in `recent-searches.ts`: key `lh-palette-recent-searches` in localStorage; limit `RECENT_SEARCH_LIMIT` 5; a query is trimmed and ignored when under 2 characters.
  2. Verified: adding a query removes any earlier entry that matches case insensitively, puts the new text first and cuts the list to 5; the helper `pushRecentSearch` is pure and never changes its input list.
  3. Verified: on the server (no `window`) reads return an empty list and writes do nothing; a corrupt or non array value reads as empty; entries that are not strings or are under 2 characters after trim are dropped on read; storage errors (private mode, quota) are swallowed.
  4. Verified: `clearRecentSearches` removes the key; there is still no per entry delete. Deleting one row means putting a control inside a cmdk item, where a click also selects the row, and this checkout has no DOM test environment to prove the interaction, so it waits for a slice that can.
  5. Gap (before this slice): the stored text kept the casing of the newest use, and a 2000 character query was stored whole. Built: every stored query is cut to 120 characters (`RECENT_SEARCH_QUERY_MAX`), counting characters rather than UTF-16 units, on the way in and on the way out of storage, and existing entries are clamped before the dedupe compares them, so a query stored before the cap is the same entry as its cut form rather than a duplicate beside it.
  6. Gap: no expiry; entries stay until cleared. Proposal: keep as is, since the list is 5 items, but clear it on sign out and when the user turns on 'Do not keep search history' (setting, new).
  7. Rule: recents never sync, never go to the server and never appear in events (device local only, as the file header says).
- **Data:** localStorage `lh-palette-recent-searches`: JSON array of up to 5 strings (verified); proposed setting `search.keepRecents` default true.
- **API and events:** Exports `pushRecentSearch`, `getRecentSearches`, `saveRecentSearches`, `rememberSearch`, `clearRecentSearches`, `RECENT_SEARCH_LIMIT` (exist).
- **UI:** No UI here; shown by RCN-002.
- **Repo placement:** apps/web/src/lib/recent-searches.ts (exists)
- **Dependencies:** RCN-002
- **Acceptance:**
  - [ ] Six distinct queries leave the 5 newest.
  - [ ] 'Foo' then 'foo' leaves one entry 'foo'.
  - [ ] A 1 character query is not stored.
  - [ ] A corrupt value reads as empty.
  - [ ] With the setting off nothing is written.
- **Test plan:** Existing tests in `search-palette.test.ts` (7 for recents, read): 'pushes newest first and caps the list at RECENT_SEARCH_LIMIT', 'dedupes case-insensitively and moves the repeat to the front', 'trims the query and ignores sub-2-char or blank queries', 'is pure and never mutates the input list', 'reads recents as [] without a window', 'save and clear are silent no-ops without a window', 'rememberSearch computes over empty storage but persists nothing in node'. New: `corrupt_json_reads_empty` (input '{bad' expects []), `non_string_entries_dropped` (input [1,'ab'] expects ['ab']), `quota_error_swallowed`, `long_query_cut_120`, `setting_off_writes_nothing`.
- **Sources:** `apps/web/src/lib/recent-searches.ts`, `apps/web/src/components/CommandPalette.tsx` and `apps/web/tests/search-palette.test.ts` (read).
- **Baseline:** `[x]` the helper, storage and 7 tests exist (verified); the 120 character cap is built (verified by running `apps/web/tests/palette-search.test.ts`). Still `[ ]`: the `search.keepRecents` setting and the per entry delete.
- **Arabic and RTL:** Arabic queries are stored as typed; the length check counts characters, not bytes.

### RCN-002 Palette recents list behavior

- **Parent / sub-features:** RCN-001.
- **What it does:** How the recents show inside the command palette.
- **Rules and edge cases:**
  1. Verified in `CommandPalette.tsx`: recents load when the palette opens (never during render) and show under a 'Recent' heading only when the debounced query is empty and the list is not empty.
  2. Verified: the query is debounced 200 ms; a search needs a non empty debounced query; the server call is `/api/search?q=` with the query URL encoded; the list is not filtered by the palette itself (`shouldFilter` false).
  3. Verified: a query is remembered when the user chooses 'Search everything for' or a result (`rememberSearch(debounced)`); choosing a recent runs `rememberSearch(q)` again, which moves it to the front.
  4. Verified: a 'Clear recents' row empties the key and the list.
  5. Verified gap: nothing is remembered when the user types and closes without choosing, which is intended; also an empty result still stores the query only if the user picks 'Search everything'.
  6. Gap: the recent row has `key=recent-<index>-<q>`; fine, but choosing a recent fills nothing in the input; proposal: Tab on a recent puts its text in the input without running it.
  7. Rule: recents are plain text rows with a clock icon labeled by text, not color; the order is newest first; the count never exceeds 5.
  8. Rule: when `search.keepRecents` is off the section and the Clear row do not show.
- **Data:** State `recents: string[]` (max 5), `debounced`, `query`.
- **API and events:** Calls `GET /api/search?q=` (exists); no new endpoint.
- **UI:** Palette with empty input: 'Recent' heading, up to 5 rows, 'Clear recents' row; with input: results and 'Search everything for ...'.
- **Repo placement:** apps/web/src/components/CommandPalette.tsx (exists)
- **Dependencies:** RCN-001
- **Acceptance:**
  - [ ] Opening the palette with 3 stored queries shows 3 rows.
  - [ ] Typing hides the Recent section.
  - [ ] Choosing a recent moves it to the first place.
  - [ ] Clear recents empties the list and the row disappears.
  - [ ] Tab on a recent fills the input.
- **Test plan:** Tests (new, component): `recents_shown_when_empty_input`, `recents_hidden_while_typing`, `choose_recent_moves_front`, `clear_row_empties`, `debounce_200ms_then_fetch` (fake timers, one call), `close_without_choose_stores_nothing`, `setting_off_hides_section`, `tab_fills_input_not_run`.
- **Sources:** `apps/web/src/lib/recent-searches.ts`, `apps/web/src/components/CommandPalette.tsx` and `apps/web/tests/search-palette.test.ts` (read).
- **Baseline:** `[x]` recents list, Clear row and 200 ms debounce exist (verified); the Tab fill and the setting are `[ ]`; no component test file for the palette exists (only the helper tests).
- **Arabic and RTL:** Section and row labels in Arabic; the list is right aligned and the clock icon sits on the start side.

### RCN-003 Search privacy and the empty states

- **Parent / sub-features:** RCN-001, RCN-002.
- **What it does:** What the palette says when there is nothing to show, and what stays private.
- **Rules and edge cases:**
  1. Verified: while fetching the palette says 'Searching...' (text uses an ellipsis character in the repo); with a query and no result it says 'No matches' with a hint to try fewer words; with no query and no recents it shows its navigation items.
  2. Rule: the query goes to `/api/search` as a URL parameter, so it can reach server access logs; the server must not log the `q` value (proposal, unverified for the current server).
  3. Rule: recents are not included in diagnostics or exports of settings; only the setting value is.
  4. Rule: the empty state offers one action, 'Clear filters' where filters exist, otherwise nothing.
  5. Rule (built): a query over 200 characters is cut before sending and the palette says 'Search uses the first 200 characters'. The cut happens in `cutSearchQuery` before the request, so the URL, the server and its access log see at most 200 characters; the cut counts characters, not UTF-16 units.
  6. Rule (built): screen reader users hear the outcome once per settled query through the announcer: '7 results.', '1 result.', 'No results.', or 'Search is unavailable right now.' A failed request is announced as a failure and the empty state says 'Search is unavailable right now.' instead of blaming the learner's words with 'No matches — try fewer words.'.
- **Data:** No new data; diagnostics include `search.keepRecents` only.
- **API and events:** `/api/search` unchanged.
- **UI:** Empty states as listed; a polite status line with the result count.
- **Repo placement:** apps/web/src/components/CommandPalette.tsx (exists)
- **Dependencies:** RCN-001, RCN-002
- **Acceptance:**
  - [ ] No match shows the hint text.
  - [x] A 250 character query sends 200.
  - [x] The result count is announced once.
  - [ ] Diagnostics hold no query text.
- **Test plan:** Tests (built, `apps/web/tests/palette-search.test.ts`, 11): `short_query_untouched`, `query_250_sends_200`, `emoji_not_split`, `arabic_counted_as_characters`, `trim_before_cut`, `no_notice_when_not_cut`, `outcome_counts`, `failure_is_not_no_results`, `recent_cut_120`, `recent_cap_and_dedupe`, `recent_list_capped_five`. Still open: `no_match_hint_text` (text exists, not pinned by a test), `count_announced_once_per_settled_query` (wiring read, not run), `diagnostics_without_queries`, `fetching_text_shown`.
- **Sources:** `apps/web/src/lib/recent-searches.ts`, `apps/web/src/components/CommandPalette.tsx` and `apps/web/tests/search-palette.test.ts` (read) and our design.
- **Baseline:** `[~]` the empty and fetching texts exist (verified); the length cut, the notice and the honest failure state are built, and the announcement is wired through the announcer (read, not run). The logging rule is still `[ ]`: whether `/api/search` logs the `q` value was not verified.
- **Arabic and RTL:** Texts exist in Arabic; the hint wording is checked by a native reader.
