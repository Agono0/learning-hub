# 17.22 Saved searches and filters

**Status:** reachable - `apps/web/app/search/page.tsx` exists and the import graph reaches it; `apps/web/tests/dom/search-page-marks.test.tsx` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover saved searches, filter syntax, sort, history, snippets, global scope and performance. Core capture is 17.1 to 17.16.

### QRY-001 Saved searches for captures

- **Parent / sub-features:** QRY-000 saved searches. Children QRY-002 to QRY-008.
- **What it does:** A search with filters can be saved by name and shown as a smart list.
- **Rules and edge cases:**
  1. A saved search stores query and filters, not results.
  2. Names are up to 60 characters.
  3. Smart lists update live.
  4. Count shows beside the name.
  5. Deleting a saved search deletes no captures.
  6. Saved searches sync.
- **Data:** `saved_searches`, migration `070` (placeholder).
- **API and events:** event `capture.search_saved`.
- **UI:** a smart list sidebar.
- **Repo placement:** `packages/core/src/capture/saved-search.ts` (new), tests `packages/core/tests/saved-search.test.ts` (new)
- **Dependencies:** CHR-005
- **Acceptance:**
  - [ ] Stores query only.
  - [ ] Live counts.
  - [ ] Delete is safe.
  - [ ] Syncs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRY-002 Filter syntax

- **Parent / sub-features:** QRY-001.
- **What it does:** Filter syntax on top of the real search. Today `/api/search` has no filter syntax: a query is split on spaces into at most 6 prefix terms joined by OR, so `tag:` style words are searched as text. The entry adds filters in front of that.
- **Rules and edge cases:**
  1. Observed `ftsExpression` outputs: `tag:biology before:2026-01-01` gives `"tag:biology"* OR "before:2026-01-01"*`; `"spaced repetition"` (with quotes) gives `"spaced"* OR "repetition"*` (quotes are stripped, so a phrase search is impossible today); `neural -network` gives `"neural"* OR "-network"*` (a minus does not exclude); `NOT x` gives `"NOT"* OR "x"*` and `x AND y` gives `"x"* OR "AND"* OR "y"*` (operator words are plain terms); `a b c d e f g h` keeps only the first 6 letters; `(foo)*` gives `"foo"*`; `e-mail` stays one term; an Arabic pair `سلام عالم` gives two prefix terms.
  2. Verified: the route cuts the query to 200 characters and `searchAll` replaces control characters with spaces and returns no hits for an empty query; the test file already checks that the expression builder removes FTS syntax characters.
  3. Verified: results are grouped per kind in a fixed order, at most 8 per kind (`PER_KIND`), and the first 24 overall are returned (`limit` default 24); there are 17 database kinds plus `task` (18 labels in `search-kinds.ts`).
  4. Rule: the parser reads `key:value` words before the free text. Keys: `tag:`, `kind:` (one of the 18 kinds), `source:` (a reading source title or id), `before:` and `after:` (dates as `YYYY-MM-DD`, in the user's time zone, end exclusive for before and start inclusive for after), `has:` (`file`, `highlight`, `link`; proposal, each needs a column check that was not verified).
  5. Rule: values may be quoted (`tag:"deep work"`); a quoted free text part becomes a phrase (`"spaced repetition"` as one FTS phrase), and a leading minus on a word excludes it (`-network` becomes a NOT term); the 6 term cap applies to free text terms only.
  6. Rule: an unknown key (`foo:bar`) is kept as text, as it is today, and the bar shows a hint 'foo is not a filter. Keys: tag, kind, source, before, after, has'.
  7. Rule: an invalid value (`before:yesterday`, `kind:cats`) is not applied; the hint names the problem and the closest valid value; the search still runs on the other terms.
  8. Rule: kinds without a tag, date or source column ignore that filter and are hidden from the result (not shown unfiltered), and the result header says 'Filters apply to Notes, Cards'.
  9. Rule: the filter chips and the typed text are one state; editing either rewrites the other, and the typed form is the stored form of a saved search (QRY-001).
  10. Rule: the filter parser lives in core as a pure function returning `{terms, phrases, excluded, filters, problems}` so web and native use one implementation.
- **Data:** No new column for parsing. A saved search stores the typed string; filter columns per kind are to be checked in the schema before use (unverified).
- **API and events:** `GET /api/search?q=` (exists; today only the free text path); proposed `filters` parsed server side from `q`.
- **UI:** Search bar with filter chips, an inline hint line, and a help popover listing the six keys with one example each; unknown key hint; chips are buttons with an accessible name 'Remove filter tag biology'.
- **Repo placement:** `packages/core/src/capture/filter-syntax.ts` (new), tests `packages/core/tests/filter-syntax.test.ts` (new)
- **Dependencies:** QRY-001
- **Acceptance:**
  - [ ] `tag:biology neural` gives the filter tag biology and the term neural.
  - [ ] `"spaced repetition"` matches the phrase, not either word alone.
  - [ ] `neural -network` excludes rows containing network.
  - [ ] `before:yesterday` shows a hint and still searches the other terms.
  - [ ] `foo:bar` shows the unknown key hint and searches `foo:bar` as text.
  - [ ] Editing a chip rewrites the text and the reverse.
- **Test plan:** Tests (core parser, new file; none of this exists today): `today_tag_colon_is_text` (documents `"tag:biology"*`), `today_quotes_stripped_no_phrase` (documents), `today_minus_is_term` (documents `"-network"*`), `today_AND_is_term` (documents), `today_cap_6_terms` (documents `a`..`f`), `parse_tag_filter`, `parse_quoted_value`, `parse_phrase`, `parse_exclusion`, `parse_before_after_dates`, `parse_invalid_date_problem`, `parse_unknown_key_text`, `parse_kind_not_in_list_problem`, `roundtrip_chips_to_text_and_back`, `arabic_terms_unchanged`; db: `filter_hides_kinds_without_column`.
- **Sources:** `packages/db/src/repos/search.ts` (lines 1 to 70 and 226 to 301), `apps/web/src/server/handlers/search/route.ts` (48 lines, all), `apps/web/src/server/handlers/search/nl/route.ts` (lines 1 to 30), `apps/web/app/search/page.tsx` (lines 95 to 150 and greps), `apps/web/src/lib/search-kinds.ts` and the case names in `packages/db/tests/search.test.ts` and `apps/web/tests/search-palette.test.ts`; the quoted `ftsExpression` outputs come from running a copy of that function here (Node 22, not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[x]` free text prefix search with OR terms, a 6 term cap, sanitising and a test exist (verified by reading and running the expression builder); the whole filter syntax, phrases, exclusion, chips and hints are `[ ]`; the proposal `has:` needs schema checks.
- **Arabic and RTL:** Arabic terms pass through as prefix terms (observed); keys stay in Latin letters and the hint explains them in Arabic; the date value is typed in ASCII digits and Arabic digits are converted before parsing (proposal).

### QRY-003 Sort and group options

- **Parent / sub-features:** QRY-001.
- **What it does:** Lists sort by date, source or title and group by day, source or tag.
- **Rules and edge cases:**
  1. Default is newest first.
  2. Group headings are real headings.
  3. The choice persists per list.
  4. Grouping by tag shows an item under each tag.
  5. Counts show per group.
  6. Sort is stable.
- **Data:** view prefs.
- **API and events:** none.
- **UI:** a view menu.
- **Repo placement:** `packages/core/src/capture/sort.ts` (new), tests `packages/core/tests/sort.test.ts` (new)
- **Dependencies:** QRY-001
- **Acceptance:**
  - [ ] Three sorts.
  - [ ] Three groups.
  - [ ] Persists.
  - [ ] Stable sort.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRY-004 Search history and suggestions

- **Parent / sub-features:** QRY-001.
- **What it does:** Recent searches are kept locally and can be cleared.
- **Rules and edge cases:**
  1. Last 20 are kept.
  2. No history is sent to the server.
  3. Clear is one action.
  4. Private mode skips history.
  5. Suggestions come from local tags only.
  6. History is off option exists.
- **Data:** local storage.
- **API and events:** none.
- **UI:** a recent list.
- **Repo placement:** `packages/core/src/capture/search-history.ts` (new), tests `packages/core/tests/search-history.test.ts` (new)
- **Dependencies:** QRY-001
- **Acceptance:**
  - [ ] Max 20.
  - [ ] Local only.
  - [ ] Clear works.
  - [ ] Off option.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRY-005 Highlight matches and context

- **Parent / sub-features:** QRY-001.
- **What it does:** Matched words and context in results. Today the database returns an FTS5 snippet of up to 12 tokens per hit (no markers), and the /search page marks query words in the snippet in the browser.
- **Rules and edge cases:**
  1. Verified: the snippet comes from `snippet(table, 1, '', '', '…', 12)`: column 1, empty start and end markers, an ellipsis `…` and at most 12 tokens (not 160 characters), so the length depends on the words. In the LIKE fallback the snippet is just the title.
  2. Verified: the page `Highlight` component splits the snippet on a case insensitive regex of the query words, skips words of 1 character, escapes regex characters, and wraps each match in `<mark class="search-mark">` (a comment says bold plus underline, so the mark never relies on color alone; the CSS was not read, unverified).
  3. Verified by reading: highlighting matches anywhere inside a word (the query `cat` marks the `cat` inside `concatenate`), while the database matches only word prefixes, so the page can mark more than the engine matched.
  4. Verified by reading: the terms list is `debounced.split(/\s+/)` with no cap, so a query with quotes keeps the quote characters in the term and a term `"spaced` would never match the text; only the database removes quotes.
  5. Verified: the palette and page show the title and the snippet; there is no match count and no scroll to the match when a result is opened (the hit link is the section page such as `/notes`, with no offset; for cards, lessons and others the link is a list or page, not the item position).
  6. Rule: the engine marks matches itself with private use markers in the snippet call, then the client turns markers into `<mark>`; the client no longer re-matches words, so it marks exactly what the engine matched.
  7. Rule: a snippet is 160 characters at most, cut at word boundaries, with an ellipsis; the engine's 12 token window is raised to 24 tokens (the FTS limit is 64) and the final cut is made in code.
  8. Rule: a result shows 'N matches' when the row holds more than one match (count the markers in a larger window).
  9. Rule: opening a result passes `?q=` and the page scrolls to the first match and moves focus to it; where the item page cannot scroll the notice says 'Match not shown on this page'.
  10. Rule: quotes are removed from the highlight terms as the engine removes them.
  11. Rule: Arabic text keeps combining marks as they are stored; whether the index folds marks (a unicode61 default may remove diacritics, the tokenizer setting was not read, unverified) decides whether a match without marks finds marked text, and a test pins it.
- **Data:** No stored data; the hit shape gains `matchCount` and `offset` (proposal).
- **API and events:** `GET /api/search?q=` (exists; `snippet` field); proposed `matchCount`, `offset` on each hit.
- **UI:** Result row with title, snippet with marks, match count, and the opened page scrolled to the first match with focus.
- **Repo placement:** `buildSnippet` and `SNIPPET_MAX_CHARS` in `packages/core/src/search/snippet.ts` (existing: the 160-character window and marked ranges, built for shared-content search under COL-123). Not built: the global search path in `packages/db/src/repos/search.ts` still asks FTS5 for a twelve-token unmarked snippet, and the page re-matches words with a regex instead of using the ranges the module returns.
- **Dependencies:** CHR-005
- **Acceptance:**
  - [ ] The query `cat` does not mark the inside of `concatenate`.
  - [ ] A snippet is at most 160 characters and ends on a word boundary.
  - [ ] A row with 3 matches shows '3 matches'.
  - [ ] Opening a note result scrolls to the first match.
  - [ ] A query with a quote mark highlights the same words the engine matched.
  - [ ] The mark is visible in forced colors (underline, not color only).
- **Test plan:** Tests (db and web; existing cases check bm25 order, tie order, prefix and escaping, LIKE fallback and recent searches): `snippet_is_12_tokens_today` (documents), `snippet_160_chars_word_boundary` (fails today), `like_fallback_snippet_is_title_today` (documents), `highlight_marks_inside_word_today` (documents `concatenate`), `highlight_marks_prefix_only` (fails today), `highlight_term_with_quote_never_matches_today` (documents), `highlight_skips_one_char_terms`, `highlight_escapes_regex_chars`, `match_count_three`, `open_result_scrolls_and_focuses` (e2e), `arabic_marked_text_match_pinned`.
- **Sources:** `packages/db/src/repos/search.ts` (lines 1 to 70 and 226 to 301), `apps/web/src/server/handlers/search/route.ts` (48 lines, all), `apps/web/src/server/handlers/search/nl/route.ts` (lines 1 to 30), `apps/web/app/search/page.tsx` (lines 95 to 150 and greps), `apps/web/src/lib/search-kinds.ts` and the case names in `packages/db/tests/search.test.ts` and `apps/web/tests/search-palette.test.ts`; the quoted `ftsExpression` outputs come from running a copy of that function here (Node 22, not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[x]` an engine snippet and a client side mark with a shape cue exist (read); the 160 character window, engine side markers, count and scroll to the match are `[ ]`; the tokenizer setting and the mark CSS were not read.
- **Arabic and RTL:** Marks must stay inside bidi runs: wrapping a match in an inline mark is safe for a single run, but a mark that crosses a Latin word inside Arabic text is checked by a visual test (unverified).

### QRY-006 Search across captures and reading

- **Parent / sub-features:** QRY-001.
- **What it does:** Scopes for the single search box. Today one search covers 18 kinds at once; there is no scope selector, but the /search page already filters the loaded hits by kind with chips.
- **Rules and edge cases:**
  1. Verified: `searchAll` queries every kind in a fixed order (notes, cards, lessons, highlights, ideas, journal, quotes, sources, projects, mind maps, canvases, palaces, goals, habits, captures, SQ3R, chats), 8 per kind, and returns the first 24 overall; so when the first kinds have 8 hits each, hits from the fourth kind on are cut off and never shown (3 kinds x 8 = 24).
  2. Verified: task hits are added by the route in front of the knowledge hits, at most 8, so tasks always come first.
  3. Verified: the page builds its kind chips from the kinds present in the loaded hits, and the chip filter works on those hits only; it does not ask the server for more of one kind (it filters a list already cut at 24).
  4. Verified: the natural language route (`POST /api/search/nl`) plans 1 to 4 keyword queries and a kind list, then runs the same search and merges hits without repeats; the question is limited to 800 characters; manual mode searches the question as typed.
  5. Rule: the scope selector has `Captures` (capture, highlight, quote, idea), `Notes` (note, journal, sq3r, chat, goal, habit), `Reading` (source, lesson), `Cards` (card, task is not a card) and `All`; the mapping is a constant table in core so the page, palette and native use it (the grouping is a proposal).
  6. Rule: choosing a scope sends `kinds=` to the server; the server returns 25 hits per page for that scope and a `nextOffset`; the 8 per kind cap applies only in `All`.
  7. Rule: `All` shows groups with a count each, and a group that holds more than 8 hits shows 'See all N in Notes' which switches the scope.
  8. Rule: the default scope is the area the user opened search from (the notes page opens `Notes`, the reading page `Reading`) and the palette opens `All`; the choice is kept for the session only.
  9. Rule: the counts per scope come from one count query per kind capped at 100 ('100+').
- **Data:** No stored data; the scope choice is session state. Proposed request fields `kinds`, `offset`.
- **API and events:** `GET /api/search?q=&kinds=&offset=` (kinds and offset proposed; `q` exists).
- **UI:** Scope selector (segmented, keyboard arrows), grouped results with counts, a 'See all' link, load more by pages of 25.
- **Repo placement:** Real: `searchAll` in `packages/db/src/repos/search.ts` with `PER_KIND`, the 24-hit cut, offset paging and a single-kind scope option. Not built: a scope selector, server-side multi-scope selection and scope counts.
- **Dependencies:** ARV-001, QRY-001
- **Acceptance:**
  - [ ] With 3 kinds holding 8 hits each, the fourth kind's hits are reachable by its scope.
  - [ ] Scope Notes returns only its kinds, 25 per page, with a next page.
  - [ ] Counts per scope show and cap at '100+'.
  - [ ] Opening search from the reading page defaults to Reading.
  - [ ] The scope resets in a new session.
  - [ ] The natural language route respects the chosen scope.
- **Test plan:** Tests (db and web; the existing cases check the 018 kinds and the LIKE fallback): `cut_at_24_hides_later_kinds_today` (documents: 3 kinds with 8 hits each leave the fourth kind unreachable), `task_hits_first_cap_8`, `chips_filter_loaded_hits_only_today` (documents), `scope_kinds_param_filters` (fails today), `scope_paging_25_next_offset` (fails today), `scope_counts_cap_100_plus`, `see_all_switches_scope`, `default_scope_from_area`, `nl_plan_merges_without_repeats`, `nl_question_over_800_chars_rejected`, `scope_mapping_covers_all_18_kinds` (checks no kind is missing from the table).
- **Sources:** `packages/db/src/repos/search.ts` (lines 1 to 70 and 226 to 301), `apps/web/src/server/handlers/search/route.ts` (48 lines, all), `apps/web/src/server/handlers/search/nl/route.ts` (lines 1 to 30), `apps/web/app/search/page.tsx` (lines 95 to 150 and greps), `apps/web/src/lib/search-kinds.ts` and the case names in `packages/db/tests/search.test.ts` and `apps/web/tests/search-palette.test.ts`; the quoted `ftsExpression` outputs come from running a copy of that function here (Node 22, not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[x]` an all kinds search with a per kind cap, task hits, kind chips and a natural language planner exist (read); a scope selector, server side scopes, paging, counts and defaults are `[ ]`; the cut at 24 is a verified limit that hides kinds.
- **Arabic and RTL:** Scope names and counts need Arabic labels; the segmented control mirrors in right to left, and counts use the user's digit set.

### QRY-007 Search performance budget

- **Parent / sub-features:** QRY-001.
- **What it does:** Search returns first results within a budget on a 10,000 item library.
- **Rules and edge cases:**
  1. Budget: first results under 300 ms local (proposal).
  2. Index builds in the background.
  3. Index rebuild is a settings action.
  4. Memory use is capped.
  5. A benchmark file lives in the repo.
  6. Failure to meet the budget is reported, not hidden.
- **Data:** index.
- **API and events:** none.
- **UI:** a rebuild action.
- **Repo placement:** `packages/core/src/capture/search-perf.ts` (new), tests `packages/core/tests/search-perf.test.ts` (new)
- **Dependencies:** QRY-001, IRQ-001
- **Acceptance:**
  - [ ] Budget measured.
  - [ ] Background build.
  - [ ] Rebuild exists.
  - [ ] Benchmark stored.
- **Test plan:** benchmark.
- **Sources:** budget is a proposal; no measured data yet (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QRY-008 Export of search results

- **Parent / sub-features:** QRY-001.
- **What it does:** Export of search results. Nothing exists. A search hit has only five fields today (kind, id, title, snippet, href), so the title, source, date and tags the entry promises are not in the result and need a join or new columns.
- **Rules and edge cases:**
  1. Verified hit shape: `kind`, numeric `id`, `title`, `snippet` (an FTS snippet of up to 12 tokens, or the title in the fallback) and `href` (a section path such as `/notes`, not a link to the item); task hits add `done`. There is no date, tag, source or original address in a hit.
  2. Verified: a search returns at most 24 hits (8 per kind), so an export of 'the current results' would hold at most 24 rows; a real export needs a server path that pages through all matches (the cut of 24 is documented in QRY-006).
  3. Verified by reading the worklog export: the CSV is built by joining lines with commas, quoting a field only when it holds a comma, a quote or a line feed, doubling quotes, with `text/csv; charset=utf-8` and a dated file name; it does not quote a carriage return, and a title that starts with `=`, `+`, `-` or `@` is written as it is.
  4. Rule: the CSV writer quotes a field that holds a comma, a quote, a line feed or a carriage return, and prefixes a single quote to any field that starts with `=`, `+`, `-`, `@` or a tab, so a spreadsheet does not run a title as a formula (general spreadsheet behavior, unverified here).
  5. Rule: the export takes the same query and filters as the search (QRY-002) and runs them server side with a page size of 200 until done, to a cap of 5000 rows; the file says 'Truncated at 5000 rows' when the cap is hit.
  6. Rule: columns for CSV: `kind,title,created_at,tags,source_title,source_url,app_link,snippet`; a column that does not exist for a kind is left empty, never filled with another field.
  7. Rule: Markdown export is a list: one line per hit as `- [title](app_link) (kind, date)`, grouped by kind with the kind label from the shared label table; the first lines are `# Search export`, the query in a code span, the filters, the date and the row count.
  8. Rule: the app link is a deep link to the item (needs a per kind item route; today `href` is a section path, so the first version uses the section path and says so in the header).
  9. Rule: private or hidden items are never included beyond what the search shows the signed in user (the search already returns only the user's own rows; this rule stays as a test).
  10. Rule: an export over 1000 rows runs as a background job and the user is told when the file is ready; below that it downloads at once.
  11. Rule: the file is built from the data at request time; no search text is written to a log.
- **Data:** No stored data for small exports; a background export keeps a job row (proposal): `id`, `query`, `row_count`, `status`, `file_path`, `created_at`, deleted after 7 days.
- **API and events:** `POST /api/capture/search/export` (proposed); the search route and `searchAll` (exist, capped at 24).
- **UI:** An export menu with CSV and Markdown, a row count preview, a truncated notice, a background progress line.
- **Repo placement:** `packages/core/src/capture/search-export.ts` (new), tests `packages/core/tests/search-export.test.ts` (new)
- **Dependencies:** QRY-001, FDV-008
- **Acceptance:**
  - [ ] An export of a query with 60 matches holds 60 rows, not 24.
  - [ ] A title that starts with `=` is written with a leading single quote in the CSV.
  - [ ] A title with a carriage return is quoted.
  - [ ] The Markdown header shows the query, filters, date and row count.
  - [ ] A 6000 match query is cut at 5000 with the notice.
  - [ ] An empty column stays empty for a kind without it.
- **Test plan:** Tests (core writer and route; the worklog export has its own cases that serve as the model): `search_cap_24_today` (documents the cut), `export_pages_past_24`, `csv_quotes_comma_quote_lf`, `csv_quotes_cr` (fails with the current writer shape), `csv_formula_prefix_equals`, `csv_formula_prefix_plus_minus_at`, `csv_header_columns_exact`, `csv_missing_column_empty`, `md_header_has_query_filters_count`, `md_groups_by_kind_label`, `export_cap_5000_notice`, `export_over_1000_background_job`, `export_only_own_rows`, `export_arabic_title_utf8_roundtrip`.
- **Sources:** `packages/db/src/repos/search.ts` (lines 52 to 66, the hit shape), `apps/web/src/server/handlers/search/route.ts` (all 48 lines), `apps/web/src/server/handlers/tasks-worklog/export/route.ts` (lines 1 to 50, the one CSV export read) and `apps/web/app/search/page.tsx` (greps); nothing about search export exists, so this entry is grounded in the hit shape and in how the existing CSV export is written.
- **Baseline:** `[ ]` no export of search results exists; a CSV writer for another export exists and lacks carriage return quoting and formula protection (read); the search returns at most 24 hits with five fields.
- **Arabic and RTL:** Arabic titles are written as UTF-8; a spreadsheet may need a byte order mark to open them correctly (a test opens the file in one tool, unverified); the Markdown file keeps `dir=auto` friendly plain lines.
