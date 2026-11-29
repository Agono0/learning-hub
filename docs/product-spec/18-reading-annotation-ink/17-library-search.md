# 18.17 Search across the reading library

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
- **What it does:** Plain words search everything, and a small set of explicit operators narrows by document, tag, kind and date without a query language to learn.
- **Rules and edge cases:**
  1. Bare words are combined with and.
  2. A quoted phrase matches the phrase.
  3. `in:` narrows to a collection, `tag:` to a tag, `kind:` to a result kind, `after:` and `before:` to dates.
  4. An unknown operator is treated as a plain word and the results say so once.
  5. A filter typed as an operator and chosen from the filter bar produce the same query, and the bar reflects what was typed.
  6. A minus prefix excludes a word.
  7. The syntax help is one short line under the box, not a separate page.
- **Data:** none beyond the index.
- **API and events:** the query is parsed into a structured filter before it reaches the database.
- **UI:** the search box with a filter bar that stays in sync with the typed query.
- **Repo placement:** `packages/core/src/search/query.ts` (new), tests `packages/core/tests/search-query.test.ts` (new).
- **Dependencies:** LSR-001.
- **Acceptance:**
  - [ ] Bare words, phrases, operators and exclusion all work.
  - [ ] An unknown operator becomes a word with one notice.
  - [ ] Typed filters and bar filters stay in sync.
- **Test plan:** unit on the parser with twenty queries, manual type a filter and check the bar.
- **Sources:** `research/logseq-inventory-02-queries.md` (verified), our design.
- **Baseline:** `[ ]` no query parser exists.
- **Arabic and RTL:** Arabic words search after folding; quoted Arabic phrases match across the stored text.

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
  6. Searching a highlight by document narrows with `in:` on the document title.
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
- **Baseline:** `[ ]` no highlight search exists.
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
- **Baseline:** `[ ]` ink is not searchable.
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
- **Baseline:** `[ ]` no folding exists in search.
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
- **Baseline:** `[ ]` no index state exists.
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
- **Baseline:** `[ ]` no index exists.
- **Arabic and RTL:** the privacy panel follows interface direction and names Arabic content as covered like any other.
