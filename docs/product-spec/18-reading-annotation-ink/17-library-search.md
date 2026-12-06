# 18.17 Search across the reading library

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/server/handlers/reading/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover finding things across every document at once: text, highlights, annotations, ink pages and recognized text. Search inside one document is 18.15 (TLR-004). Verified anchors: `packages/core/src/anchored/` (annotation rows), `packages/core/src/reading.ts` (highlight rows with triage state), `packages/db/src/schema.ts` for the search columns that exist today. Research: `research/obsidian-inventory-02-queries.md` (verified), `research/logseq-inventory-02-queries.md` (verified).

### LSR-001 What the search covers

- **Parent / sub-features:** LSR-000 library search. Children LSR-002 query syntax, LSR-003 results, LSR-004 highlight search, LSR-005 ink and recognized text, LSR-006 Arabic folding, LSR-007 empty and slow states, LSR-008 privacy of the index.
- **What it does:** One search box finds documents by title and text, and finds highlights and annotations by their own text, with each result labeled by what it is.
- **Rules and edge cases:**
  1. Results are grouped by kind: documents, highlights, annotations and ink pages with recognized text.
  2. A document result matches on title, author or body text, and says which one matched.
  3. A highlight result shows the highlighted text with the match marked and the document title.
  4. An annotation result shows the note text and its document, and a drawing annotation with no text is not matched by text search.
  5. Recognized text is searchable and labeled as recognized (TLR-004).
  6. A query matches whole words by default, with an explicit prefix match when the user adds a wildcard.
  7. Search never returns an item the user cannot open, including deleted and removed pages.
- **Data:** a search index table per kind; `search_documents`, `search_highlights`, `search_annotations` with text and document id, migration `050` (placeholder).
- **API and events:** `GET /api/search?q=&kind=`; no event.
- **UI:** a global search box with grouped results and a kind filter.
- **Repo placement:** `packages/core/src/search/library.ts` (new), `apps/web/app/search/` (new), tests `packages/core/tests/library-search.test.ts` (new).
- **Dependencies:** SHE-001, ANN-001, TLR-003.
- **Acceptance:**
  - [ ] Each kind is grouped and labeled.
  - [ ] A document result names the field that matched.
  - [ ] Deleted pages never appear.
  - [ ] A text-less drawing is not matched by text.
- **Test plan:** unit on the four kinds, manual search with a term present in two kinds, check of a deleted page.
- **Sources:** `packages/db/src/schema.ts` (verified existing text columns), our design.
- **Baseline:** `[~]` full text search exists for some tables; there is no unified search surface.
- **Arabic and RTL:** results follow interface direction and Arabic text is shown as stored, with the match marked in logical order.

### LSR-002 Query syntax that stays simple

- **Parent / sub-features:** LSR-001.
- **What it does:** Query syntax for the source library. The real search is simpler and different from the plan: words are joined with OR, only the first 6 words count, and quotes and brackets are removed. This entry records that and sets the first operators on top of it.
- **Rules and edge cases:**
  1. Verified: `ftsExpression` splits the query on white space, deletes the characters `"`, `*`, `(` and `)` from each word, drops empty words, keeps only the first 6, and builds `"word"* OR "word"* ...`; every word is a prefix match and the words are joined with OR, not AND. A search for `neural network` therefore returns any source containing a word that starts with `neural` or a word that starts with `network`, ranked by relevance.
  2. Verified: because quotes are deleted, a quoted phrase is not a phrase search; `"neural network"` becomes two prefix words with OR. A minus sign is not an operator: `-draft` becomes the prefix word `-draft` (it matches nothing unless a word starts with a minus). `kind:pdf` becomes one prefix word `kind:pdf`, which tokenizes inside the engine into `kind` and `pdf` (the engine's tokenizer was not read, unverified).
  3. Verified: a seventh word and later words are ignored without a message; a query of only the removed characters (`""`, `()`) returns no hits and mode `fts5`; control characters are replaced with spaces first (a NUL used to cause an error).
  4. Verified: one `text` column holds the title and the whole content joined with a space, so a title word and a body word weigh the same; there is no title boost, and a match is reported with a 12 word snippet from the text, which can start inside the body even when the title matched.
  5. Verified: results are limited to 8 per kind and 24 overall in the all kinds search; the library needs its own search that returns only sources and more than 8 (the function has no way to ask for sources only; unverified for callers that were not read).
  6. Verified: when the full text tables are missing the search falls back to a substring match on title and content; the substring path has no ranking and `mode` says `like` so the screen can show it.
  7. Rule: the library search parses the query into a structure before the database: words, phrases (a quoted run), excluded words (a leading minus), and the operators `kind:`, `tag:` (when tags exist for sources), `title:`, `in:`, `after:` and `before:`; an unknown operator `foo:bar` is kept as a word and the results line says 'foo: was searched as text'. Correction (area 17 build): a document title narrows with `title:`, not `in:`. `in:` already means a scope across the product (`in:files`, `in:pages`), and the library reuses the platform parser, so `in:` keeps that meaning.
  8. Rule: words are joined with AND by default (the plan), a phrase uses the engine's phrase form, an excluded word uses NOT; the 6 word limit becomes 12 and the screen says when words were left out.
  9. Rule: `kind:` accepts only the six stored kinds (pdf, epub, article, paste, youtube, markdown) and shows the list when the value is wrong; `after:` and `before:` accept `YYYY-MM-DD` and filter on `added_at`; an invalid date is shown as an error under the box, not ignored.
  10. Rule: the title is indexed as its own column with a weight (proposal: title 3 times body) so a title match ranks first; this needs a migration that rebuilds the shadow table.
  11. Rule: a typed operator and the same filter chosen from the filter bar produce the identical structured filter (tested by comparing the two).
- **Data:** Proposed migration (091 placeholder): `fts_sources` rebuilt with columns `ref`, `title`, `body`; no new column on `sources`.
- **API and events:** Proposed `parseLibraryQuery(text)` returning `{words, phrases, excluded, filters, unknown}` (pure, in core) and `searchSources(db, parsed, limit, offset)` in the db package.
- **UI:** A search box with one short help line under it, a results line naming unknown operators and words left out, and chips for active filters.
- **Repo placement:** `packages/core/src/search/query.ts` (new), tests `packages/core/tests/search-query.test.ts` (new).
- **Dependencies:** LSR-001.
- **Acceptance:**
  - [ ] `neural network` returns only sources containing both words (today: either).
  - [ ] `"neural network"` matches only the phrase.
  - [ ] `-draft` excludes sources containing the word draft.
  - [ ] `kind:pdf` filters to PDF sources and shows a chip.
  - [ ] `foo:bar` is searched as text and the results line says so.
  - [ ] A query with 13 words says that 1 word was left out.
- **Test plan:** Tests (core parser and db search; the repo has tests for `ftsExpression` whose cases were not read): `expression_prefix_or_today` (`neural network` gives the two prefix words joined with OR), `expression_quotes_removed_today`, `expression_first_6_words_only_today`, `expression_only_removed_chars_returns_no_hits`, `expression_nul_replaced`, `parse_words_phrases_excluded`, `parse_kind_operator_valid_and_invalid`, `parse_after_before_valid_date`, `parse_invalid_date_error`, `parse_unknown_operator_kept_as_word`, `parse_13_words_reports_one_left_out`, `search_and_semantics_two_words` (fails today), `search_phrase` (fails today), `search_exclusion` (fails today), `title_match_ranks_above_body_match` (fails today), `typed_and_chip_filter_identical`, `like_fallback_reports_mode_like`.
- **Sources:** `packages/db/src/repos/search.ts` (`ftsExpression`, lines 228 to 236; `searchAll`, from line 238; the source spec at about line 147; `PER_KIND = 8` at line 66), `packages/db/src/migrations/018-fts-omni.ts` (the `fts_sources` table: columns `ref` and one `text` column holding title and full content joined, kept in step by insert, update and delete triggers) and `apps/web/src/server/handlers/reading/route.ts` (the source list route); all by reading, none run.
- **Baseline:** `[~]` prefix full text search over title and content exists with OR semantics, a 6 word limit and a substring fallback (read); AND, phrases, exclusion, operators, title weight, a sources only search and word limit messages are `[ ]`.
- **Arabic and RTL:** Prefix matching works on Arabic words as stored; whether the engine's tokenizer folds Arabic diacritics and letter variants was not read (unverified), so a search typed without diacritics may miss a title with them; the plan is the shared fold of ARS-001 applied to both sides.

### LSR-003 Results that explain why they matched

- **Parent / sub-features:** LSR-001.
- **What it does:** Each result shows one line of context with the match marked, the document, the page or position, and a way to jump straight there.
- **Rules and edge cases:**
  1. The context line is the sentence around the first match, trimmed to one line.
  2. The match is marked visually and exposed to a screen reader as emphasized text, not color only.
  3. A result shows the document title, the page number where the document has pages, and the collection.
  4. Jumping opens the document at the match with the match flashed once, respecting reduced motion.
  5. Results are ordered by kind relevance first, then by last read time, and the order is stated in one line.
  6. Up to twenty results show per kind with a show more that keeps the query.
  7. A result whose document was removed since indexing opens the not found state with the title kept.
- **Data:** reads the index plus document metadata.
- **API and events:** the search endpoint returns context and position per result.
- **UI:** result rows with context, marks and a jump action.
- **Repo placement:** `apps/web/src/components/search/Results.tsx` (new), tests `apps/web/tests/search-results.test.ts` (new).
- **Dependencies:** LSR-001, PGM-008.
- **Acceptance:**
  - [ ] The context line surrounds the first match.
  - [ ] The match is exposed to a screen reader.
  - [ ] Jump lands on the match and flashes once.
  - [ ] A removed document keeps its title in the not found state.
- **Test plan:** UI test with four result kinds, manual screen reader run, reduced motion check.
- **Sources:** our design.
- **Baseline:** `[ ]` no search results surface exists.
- **Arabic and RTL:** context lines keep the document's own direction inside an interface-language row.

### LSR-004 Search inside highlights and their review state

- **Parent / sub-features:** LSR-001.
- **What it does:** Highlights can be searched by their text and filtered by triage state, so the user can find what they kept, what is new and what they discarded.
- **Rules and edge cases:**
  1. A highlight result shows its triage state as a word, and the state filter offers the three states.
  2. Discarded highlights are searchable but marked discarded, and are excluded from results by default.
  3. A highlight with a review prompt shows a link to the prompt.
  4. Search results respect the same triage rules as resurfacing: only kept highlights feed review.
  5. A highlight whose source text changed and could not be re-anchored is listed with a re-anchor needed mark.
  6. Searching a highlight by document narrows with `title:` on the document title (see the LSR-002 correction on why not `in:`).
  7. The highlight search never includes ink strokes or images.
- **Data:** reads `search_highlights` with triage state and prompt link.
- **API and events:** `kind:highlight` with a `state:` filter.
- **UI:** highlight results with a state chip and a prompt link.
- **Repo placement:** `packages/core/src/search/highlights.ts` (new), tests `packages/core/tests/search-highlights.test.ts` (new).
- **Dependencies:** LSR-001, ANN-004, RPI-005.
- **Acceptance:**
  - [ ] The three states are filterable and shown.
  - [ ] Discarded highlights are excluded by default.
  - [ ] An unanchored highlight is marked.
  - [ ] Ink and images never appear as highlight results.
- **Test plan:** unit on the state filter, manual search with one highlight per state.
- **Sources:** `packages/core/src/reading.ts` (verified `HighlightTriageState`), our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/search/highlights.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no highlight search exists.
- **Arabic and RTL:** Arabic highlight text matches through folding and displays as stored.

### LSR-005 Ink pages and recognized text in search

- **Parent / sub-features:** LSR-001.
- **What it does:** A page of handwriting becomes searchable only after recognition, and the result says it came from handwriting so the user can judge it.
- **Rules and edge cases:**
  1. Handwriting recognition is opt in per page or per notebook, never automatic for every stroke.
  2. A recognized ink page is indexed with a handwriting mark and its confidence band.
  3. A result jumps to the page and highlights the recognized region, not the strokes.
  4. Unrecognized ink is never searched and never silently excluded from a count; the count line says how many pages are not recognized.
  5. A re-run replaces the indexed text for that page.
  6. Recognition text is deleted when the page is deleted.
  7. A page with both typed text and handwriting indexes both, with separate marks.
- **Data:** `ink_page_text` (page id, text, confidence, model version, recognized at), migration `050` (placeholder).
- **API and events:** `POST /api/ink/pages/:id/recognize`; event `ink.recognized`.
- **UI:** a recognize action on the page menu, a handwriting mark in results, and a count line naming unrecognized pages.
- **Repo placement:** `packages/core/src/search/ink.ts` (new), tests `packages/core/tests/search-ink.test.ts` (new).
- **Dependencies:** LSR-001, TLR-005, INK-001.
- **Acceptance:**
  - [ ] Recognition is opt in and its results are marked.
  - [ ] A jump highlights the region, not the strokes.
  - [ ] The count line names unrecognized pages.
  - [ ] Deleting a page deletes its recognized text.
- **Test plan:** unit on the index update and deletion, manual recognize and search, check of the count line.
- **Sources:** our design; confidence bands follow TLR-005.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/ink/HandwritingSearch.tsx`, `apps/web/src/server/handlers/search/ink/route.ts`, `packages/core/src/search/ink.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: ink is not searchable.
- **Arabic and RTL:** Arabic handwriting recognition is offered explicitly and its results display as stored, with the mark in logical order.

### LSR-006 Arabic folding in search

- **Parent / sub-features:** LSR-001.
- **What it does:** Arabic search matches the same word written with or without diacritics, with alef and ya variants and with tatweel, and displays the original spelling.
- **Rules and edge cases:**
  1. Indexing and querying use the shared Arabic normalizer, so both sides fold the same way.
  2. Diacritics, tatweel and the alef variants are folded; the display text is never folded.
  3. Arabic-Indic and Western digits are matched together only when the user enables digit folding, and the setting is stated.
  4. A Latin query inside an Arabic document matches Latin text in that document.
  5. A folded match marks the original characters in the display, not the folded ones.
  6. Persian and Urdu letter variants are folded only for the letters the user's locale includes.
  7. Folding never merges two different words into one result without the mark showing the original.
- **Data:** a folded text column per indexed row, filled at write time.
- **API and events:** the indexer and the query builder call the same normalizer.
- **UI:** a digit folding switch in search settings, with one line of explanation.
- **Repo placement:** `packages/core/src/search/fold.ts` (new), tests `packages/core/tests/search-fold.test.ts` (new).
- **Dependencies:** LSR-001, ARS-001.
- **Acceptance:**
  - [ ] Diacritics and alef variants match.
  - [ ] Display text is the original spelling.
  - [ ] Digit folding follows the setting.
  - [ ] Latin queries match Latin text in Arabic documents.
- **Test plan:** unit with a paired fixture of folded and unfolded spellings, manual search in both languages.
- **Sources:** the shared Arabic normalizer (ARS-001), `research/cldr-arabic-numbers-dates-bidi-04.md` (verified).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/search/fold.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no folding exists in search.
- **Arabic and RTL:** this entry is the Arabic and RTL requirement for search; results follow interface direction while text keeps its own.

### LSR-007 Empty results, slow results and no index

- **Parent / sub-features:** LSR-001.
- **What it does:** A search that finds nothing, takes long, or runs before the index is built says which of those happened, instead of showing an empty list.
- **Rules and edge cases:**
  1. No match shows the query, a clear action and two suggestions: search titles only, or search inside one document.
  2. A slow query shows results as they arrive with a progress line, and never a spinner over the whole page.
  3. A query that times out returns partial results with a line stating that some kinds did not finish.
  4. An unbuilt or rebuilding index shows one line with progress and the actions that still work, which are title and metadata search.
  5. A query shorter than three characters returns a hint instead of scanning everything.
  6. A failed index write is retried in the background and never blocks a save.
  7. The index state is visible in settings with a rebuild action.
- **Data:** `search_index_state` (kind, state, updated at), migration `050` (placeholder).
- **API and events:** the search endpoint returns a state field; event `search.index_rebuilt`.
- **UI:** four distinct states in the search surface and an index panel in settings.
- **Repo placement:** `packages/core/src/search/state.ts` (new), tests `packages/core/tests/search-state.test.ts` (new).
- **Dependencies:** LSR-001.
- **Acceptance:**
  - [ ] The four states are distinct and worded differently.
  - [ ] A timeout returns partial results with a line.
  - [ ] A save never fails because of the index.
  - [ ] Rebuild is available and shows progress.
- **Test plan:** unit on the state machine, manual search with the index disabled, timeout simulation.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/search/state.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no index state exists.
- **Arabic and RTL:** state copy follows interface language.

### LSR-008 The index is local and says so

- **Parent / sub-features:** LSR-001.
- **What it does:** The search index is built from the user's own content and stays with their data, and the privacy panel names it as a stored copy.
- **Rules and edge cases:**
  1. The index is stored in the user's own database, never in a third party service.
  2. The index is included in export when the user exports everything, and excluded from a per document export.
  3. Deleting a document removes its index rows in the same operation.
  4. The index holds text excerpts, so the privacy panel lists it as a copy of content with the same retention as the document.
  5. An ink recognition index entry is deleted with its page.
  6. Search queries are not logged with their text; only a count and the duration are recorded.
  7. Turning search off deletes the index and leaves documents intact, with a line explaining the consequence.
- **Data:** index tables; `settings.search_enabled`.
- **API and events:** index maintenance on write and delete; event `search.disabled`.
- **UI:** a privacy panel row for the search index and a search toggle in settings.
- **Repo placement:** `packages/core/src/search/privacy.ts` (new), `packages/db/src/schema.ts` (index tables), tests `packages/core/tests/search-privacy.test.ts` (new).
- **Dependencies:** LSR-001, RDX-001, PRV-001.
- **Acceptance:**
  - [ ] The index lives in the user's database.
  - [ ] Deleting a document removes its rows at once.
  - [ ] Query text is never logged.
  - [ ] Turning search off deletes the index only.
- **Test plan:** unit on the deletion path, inspection of logs after ten searches, manual toggle off and check.
- **Sources:** our design; retention rules per RDX-002.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/search/privacy.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no index exists.
- **Arabic and RTL:** the privacy panel follows interface direction and names Arabic content as covered like any other.
