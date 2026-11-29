# 17.22 Saved searches and filters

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
- **Dependencies:** ['CHR-005']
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
- **What it does:** A small filter syntax supports tag, source, date and has attachment, with a visual builder beside it.
- **Rules and edge cases:**
  1. Syntax: tag:, source:, before:, after:, has:file (proposal).
  2. Invalid syntax shows an inline hint.
  3. The builder and the syntax stay in sync.
  4. Unknown keys are treated as text.
  5. Quotes group words.
  6. A help line lists the keys.
- **Data:** none.
- **API and events:** none.
- **UI:** a search bar with a builder.
- **Repo placement:** `packages/core/src/capture/filter-syntax.ts` (new), tests `packages/core/tests/filter-syntax.test.ts` (new)
- **Dependencies:** ['QRY-001']
- **Acceptance:**
  - [ ] Keys work.
  - [ ] Invalid hint shown.
  - [ ] Builder in sync.
  - [ ] Help lists keys.
- **Test plan:** parser unit test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Dependencies:** ['QRY-001']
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
- **Dependencies:** ['QRY-001']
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
- **What it does:** Results show matched words highlighted and a snippet of context.
- **Rules and edge cases:**
  1. Snippet is 160 characters around the first match.
  2. Highlight is by weight and underline, not color alone.
  3. Multiple matches show a count.
  4. Arabic matches show diacritics intact.
  5. Snippets cut at word boundaries.
  6. Opening a result scrolls to the match.
- **Data:** none.
- **API and events:** none.
- **UI:** result rows.
- **Repo placement:** `packages/core/src/capture/snippets.ts` (new), tests `packages/core/tests/snippets.test.ts` (new)
- **Dependencies:** ['CHR-005']
- **Acceptance:**
  - [ ] Snippet size holds.
  - [ ] Not color alone.
  - [ ] Opens at match.
  - [ ] Arabic intact.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** highlight spans respect bidi runs.

### QRY-006 Search across captures and reading
- **Parent / sub-features:** QRY-001.
- **What it does:** One search box can include captures, reading notes and documents, with a scope selector.
- **Rules and edge cases:**
  1. Scopes: captures, notes, documents, all.
  2. Results group by scope.
  3. Default scope is the current area.
  4. Scope persists per session.
  5. Counts per scope show.
  6. Results load in pages of 25.
- **Data:** none.
- **API and events:** none.
- **UI:** a scope selector.
- **Repo placement:** `packages/core/src/capture/global-search.ts` (new), tests `packages/core/tests/global-search.test.ts` (new)
- **Dependencies:** ['ARV-001', 'QRY-001']
- **Acceptance:**
  - [ ] Four scopes.
  - [ ] Grouped results.
  - [ ] Paging of 25.
  - [ ] Counts per scope.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Dependencies:** ['QRY-001', 'IRQ-001']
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
- **What it does:** Results export as a list in Markdown or CSV with links.
- **Rules and edge cases:**
  1. Export holds the current filtered results.
  2. Fields: title, source, date, tags.
  3. Links are app links and original URLs.
  4. Large exports run in the background.
  5. The file header states the query.
  6. Private items are included only if visible to the user.
- **Data:** none.
- **API and events:** `POST /api/capture/search/export`.
- **UI:** an export action.
- **Repo placement:** `packages/core/src/capture/search-export.ts` (new), tests `packages/core/tests/search-export.test.ts` (new)
- **Dependencies:** ['QRY-001', 'FDV-008']
- **Acceptance:**
  - [ ] Current results exported.
  - [ ] Header states query.
  - [ ] Background for large.
  - [ ] Visibility respected.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
