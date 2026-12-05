# 18.6 Reading workflows, synthesis and citations

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/reading.ts` holds `nextFragment` (default `wordsPerDay` 800), `ReadingSource` and `ReadingFragment` (verified). Research: `../research/onenote-inventory-01-ink-audio-search-ocr.md` and `../research/audit-learning-ink.md`. The Zotero and Mendeley citation research files are QUARANTINED and are not used or cited here; the citation model below is our own.

### RWF-001 Daily reading fragment

- **Parent / sub-features:** RWF-000. Children RWF-002 session, RWF-003 progress.
- **What it does:** A long text is split into daily fragments of a set word count, and the reader shows today's fragment with the next one queued for tomorrow.
- **Rules and edge cases:**
  1. Splitting uses `nextFragment` from `packages/core/src/reading.ts` with the user's `wordsPerDay`.
  2. A fragment ends at a sentence boundary, never mid-sentence, even if that exceeds the target by up to 10 percent.
  3. Changing the word count applies from the next fragment, not the current one.
  4. A missed day does not merge two fragments into one; the queue keeps the order and shows a count of missed days.
  5. A source shorter than one fragment completes in one session.
- **Data:** `reading_sources(id, title, words, words_per_day)` and fragment positions.
- **API and events:** `GET /api/reading/today`.
- **UI:** Today card with the fragment and a continue action.
- **Repo placement:** `packages/core/src/reading.ts` (existing), page `apps/web/app/page.tsx` (existing, verify), tests `packages/core/tests/reading-fragment.test.ts` (new).
- **Dependencies:** RDG-002.
- **Acceptance:**
  - [x] `nextFragment` exists with the 800 word default.
  - [ ] Fragments end at a sentence boundary.
  - [ ] A word count change applies from the next fragment.
  - [ ] Missed days do not merge fragments.
- **Test plan:** unit over 5 texts, e2e Today flow, manual.
- **Sources:** our design; `nextFragment` is verified code.
- **Baseline:** `[~]` `nextFragment` exists; the surface is `[ ]`.
- **Arabic and RTL:** sentence boundaries use Arabic punctuation and the fragment card renders right to left.

### RWF-002 Reading session summary

- **Parent / sub-features:** RWF-001.
- **What it does:** Reading session summary. Reading the page: today the end of a fragment has no summary at all. The only controls are 'Next fragment' (which stores the next position and loads the next fragment at once) and 'Finish source' on the last one. Nothing records how long the fragment took or how many highlights were made in it, so two of the three numbers have no source yet.
- **Rules and edge cases:**
  1. Verified (page, by reading): the buttons call the source patch with the next position from the fragment; the schema accepts a position from 0 to 100; the page keeps no start time for a fragment, so the time spent cannot be read from anything stored today.
  2. Verified (page, by reading): when a fragment's text first shows, the page records an exposure for its words (the same tokenizer as the server, capped per fragment); the summary can reuse the word count the fragment already carries (`words`, from the fragment calculation), so the 'words read' number needs no new data.
  3. Verified (core, observed by running): `extractHighlightCandidates` on a fragment returns nothing for Arabic text, for text without cue words, and for sentences over 400 characters, and returns candidates whose cues match inside words (HLQ-001); so a question section built from it is empty for many fragments and weak for some.
  4. Verified (core): the fragment calculation returns `done: true` with an empty text when the stored position is 100, so a summary after the last fragment must not rely on the next fragment's text.
  5. Rule: the page notes the time a fragment was shown (monotonic clock) and the time of the click; a fragment shown less than 5 seconds is not counted as read (time and words are left out of the summary); a tab hidden for more than 2 minutes pauses the clock.
  6. Rule: the summary shows three numbers: words in the fragment (from `words`), active time in minutes with one decimal, and the highlights kept in this fragment (a count of highlights whose text lies in the fragment; the match is by text inclusion, proposal) and the reading speed in words per minute only when the time is at least 20 seconds.
  7. Rule: the question is a cloze made from the first candidate with the key term hidden; when there are no candidates the section is not shown (as the existing rule says) and the screen says nothing about it.
  8. Rule: the summary is shown between fragments for 'Next fragment' only when the learner turned the summary on; the default is off, so the one click flow stays as it is.
  9. Rule: the last fragment's summary is followed by 'Finish source' and the existing archive options; the summary view creates no record except the session time (below).
  10. Rule: the active time of a fragment is stored in a session total on the source (`read_ms`), so the source list can show 'about 2 h read' later.
- **Data:** Proposed (migration 091 placeholder): `reading_sessions(id, source_id, fragment_from_word, fragment_to_word, active_ms, ended_at)` and a setting `reading.showSummary` (default false). No stored field for the summary screen itself.
- **API and events:** Existing `PATCH /api/reading/{id}` with `position` (0 to 100). Proposed: `POST /api/reading/{id}/sessions` with the fragment word range and the active time; no route change for the summary view.
- **UI:** A one screen summary with three numbers, an optional question with Skip and Show answer, and 'Next fragment' as the primary action; no motion unless allowed.
- **Repo placement:** `apps/web/src/components/ReadingSummary.tsx` (new), tests `apps/web/tests/reading-summary.test.ts` (new).
- **Dependencies:** RWF-001, ANN-008.
- **Acceptance:**
  - [ ] With the summary off, 'Next fragment' loads the next fragment at once as today.
  - [ ] With it on, the summary appears and shows the word count of the fragment.
  - [ ] A fragment shown for 3 seconds shows no time or speed.
  - [ ] An Arabic fragment shows no question section and no empty gap.
  - [ ] The last fragment's summary offers 'Finish source'.
  - [ ] The active time excludes 5 minutes of a hidden tab.
- **Test plan:** Tests (web): `next_fragment_patches_position_without_summary_today` (documents, by reading), `summary_off_keeps_one_click_flow`, `summary_on_shows_words_from_fragment`, `fragment_under_5s_hides_time_and_speed`, `speed_hidden_under_20s`, `hidden_tab_pauses_clock_after_2_min`, `no_candidates_no_question_section`, `arabic_fragment_has_no_question_today` (documents, from the extractor run), `last_fragment_summary_has_finish`, `summary_creates_no_page`, `session_post_stores_active_ms`, `position_patch_rejects_over_100`.
- **Sources:** `apps/web/app/reading/page.tsx` (lines 220 to 245 the per fragment exposure record, 749 to 756 and 950 to 977 the fragment text and the 'Next fragment' and 'Finish source' buttons), `apps/web/src/server/handlers/reading/[id]/route.ts` (line 10: `position` is a number from 0 to 100), `packages/core/src/reading.ts` (`nextFragment`, `extractHighlightCandidates`; behavior observed by running a copy, see 18/77); the page and route by reading, not run.
- **Baseline:** `[~]` the fragment calculation, the position patch, the 'Next fragment' and 'Finish source' buttons and a per fragment exposure record exist (read); the summary screen, a fragment timer, highlight counts per fragment, the session record and the setting are `[ ]`; the earlier note that nothing exists stays true for the summary itself.
- **Arabic and RTL:** Numbers use the learner's digit setting; the screen mirrors; a cloze question is only offered for languages the extractor supports (English today, Arabic after HLQ-001's rules).

### RWF-003 Reading progress across sessions

- **Parent / sub-features:** RWF-001, PDF-012.
- **What it does:** Progress per source is shown as words read and days active, and a source that has not been opened for 14 days appears in a "paused" group rather than being deleted.
- **Rules and edge cases:**
  1. Progress is words read over total words for text sources and pages over total pages for PDFs.
  2. A paused source keeps its position and highlights.
  3. Resuming a paused source continues from its position with no penalty state.
  4. The paused group is collapsed by default.
  5. Deleting a source asks about its highlights and notes separately.
- **Data:** reading statistics rows from PDF-012.
- **API and events:** `GET /api/reading/progress`.
- **UI:** progress list with active and paused groups.
- **Repo placement:** `packages/core/src/reading/progress.ts` (new), tests `packages/core/tests/reading-progress.test.ts` (new).
- **Dependencies:** RWF-001, PDF-012.
- **Acceptance:**
  - [ ] Progress uses the right unit per source type.
  - [ ] A paused source keeps its highlights.
  - [ ] Resuming shows no penalty.
  - [ ] Deleting asks about annotations.
- **Test plan:** unit on progress math, e2e pause and resume, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no progress view exists.
- **Arabic and RTL:** numbers and dates use locale format.

### RWF-004 Citation record for a source

- **Parent / sub-features:** RWF-000, area 15.
- **What it does:** Each source can carry a citation record: authors, title, year, publisher, identifier, URL and accessed date, filled by the user or from the file metadata.
- **Rules and edge cases:**
  1. Fields are free text with validation for the year and the identifier format.
  2. Import fills what the file metadata provides and marks the rest empty, never guessed.
  3. A citation with no author and no year is allowed and marked incomplete.
  4. The citation is editable at any time and the change applies to future exports.
  5. One source has exactly one citation record.
- **Data:** `citations(source_id, authors, title, year, publisher, identifier, url, accessed_at)` in migration `040` (placeholder).
- **API and events:** `PUT /api/sources/:id/citation`.
- **UI:** citation panel on the source with an incomplete badge.
- **Repo placement:** `packages/core/src/citations/model.ts` (new), tests `packages/core/tests/citation-model.test.ts` (new).
- **Dependencies:** RDG-001, PDF-001.
- **Acceptance:**
  - [ ] Import fills only what the file provides.
  - [ ] An incomplete citation is marked.
  - [ ] Edits apply to future exports.
  - [ ] One record per source.
- **Test plan:** unit on the validator, import test with 3 file types, manual.
- **Sources:** our design; the model is our own and no third party citation service is a dependency.
- **Baseline:** `[ ]` no citation record exists.
- **Arabic and RTL:** Arabic author names and titles render with their own direction in the panel and in exports.

### RWF-005 Citation styles for export

- **Parent / sub-features:** RWF-004.
- **What it does:** Citation styles for export. There is no citation code and no author or year data: a source row holds a kind, a title, an address and dates. The styles can be built only after those fields exist, and the first version can produce the title and address line honestly.
- **Rules and edge cases:**
  1. Verified: the `sources` table has `title`, `url`, `kind` and `added_at` and nothing else that a citation needs (no author, year, publisher, page range or identifier); the page ingest reads a title from the page and the EPUB path reads a book title, but neither reads an author or a date (the page title reading and the EPUB metadata reading were read only for the title in earlier entries).
  2. Verified: a highlight has no page, so a page in a citation cannot come from stored data.
  3. Rule: the three styles stay as the entry says (author-date like, numeric like, plain line) and are named 'Author and year', 'Numbered' and 'Plain line' in the app, never with the name of an official standard.
  4. Rule: required fields per style: Author and year needs author and year; Numbered needs author, title and year; Plain line needs a title only. A missing field is shown as `[author]`, `[year]` or `[page]` in the line, and the preview says 'N fields missing'.
  5. Rule: a title only source (every source today) gives for the Plain line style: `Title. Address. Saved 2026-11-30.` The saved date is the `added_at` date in the user's time zone and is labeled 'Saved', never presented as a publication year.
  6. Rule: fixed fixtures: 5 records per style in a core test file, with expected strings written by hand from the style's own rules in the spec (so the test checks the rule, not the code); the fixtures include a record with no author, a record with 7 authors (all names, never 'et al' unless the style says so), a title with a colon, a title in Arabic, and an address with a query string.
  7. Rule: author names are stored as given and are not reformatted unless a 'given name, family name' split was stored; an unsplit name is printed as typed.
  8. Rule: copy one citation copies the line as plain text; export all citations of a document writes a list in the chosen style, one per line, numbered for the Numbered style, in the order of first use in the notes (the order of highlight creation).
  9. Rule: the style picker remembers the last style per user and shows the preview of the current source before copying.
  10. Rule: the fields are edited on the source (author, year, publisher, page range) and an empty edit is allowed; nothing is fetched from a third party service to fill them (no new web fetching, no paid services).
  11. Rule: citation text never includes the user's notes or highlights, only the source fields.
- **Data:** Proposed columns on `sources` (migration 089 placeholder): `author` (text, the name as typed), `published_year` (integer 1 to 2100, nullable), `publisher` (text), `page_range` (text), `identifier` (text, a DOI or ISBN as typed, not checked).
- **API and events:** Proposed pure `formatCitation(source, style)` and `formatCitationList(sources, style)` in core; `PATCH /api/reading/:id` accepts the new fields (the route exists; its schema was not read).
- **UI:** Style picker, a preview line, copy button, export all button, an edit panel for the source fields, a missing fields count.
- **Repo placement:** `packages/core/src/citations/styles.ts` (new), tests `packages/core/tests/citation-styles.test.ts` (new).
- **Dependencies:** RWF-004.
- **Acceptance:**
  - [ ] Three styles are listed by plain names.
  - [ ] A source with only a title gives the Plain line with the saved date and no invented author.
  - [ ] A missing author shows `[author]` in the two author styles and a missing count in the preview.
  - [ ] The 5 record fixtures per style pass.
  - [ ] Export all numbers the Numbered style from 1 in highlight order.
  - [ ] No field is filled from a web request.
- **Test plan:** Tests (core, new; none exist): `plain_line_title_only_with_saved_date`, `author_year_missing_author_placeholder`, `author_year_missing_year_placeholder`, `numbered_missing_year_placeholder`, `style_fixture_1_to_5_author_year`, `style_fixture_1_to_5_numbered`, `style_fixture_1_to_5_plain`, `seven_authors_all_listed`, `title_with_colon_kept`, `arabic_title_kept_as_typed`, `address_with_query_string_kept`, `unsplit_author_printed_as_typed`, `export_all_numbered_from_1_in_highlight_order`, `saved_date_uses_user_time_zone`, `citation_never_contains_notes`; web: `preview_shows_missing_count`, `style_choice_remembered`.
- **Sources:** `packages/db/src/schema.ts` (the `sources` table, lines 258 to 275, and the `highlights` table, lines 277 to 296), `packages/db/src/repos/reading.ts` (`listHighlights`, lines 215 to 226), `packages/core/src/reading.ts` (triage and `extractHighlightCandidates`, about lines 200 to 330), `apps/web/src/server/handlers/reading/highlights/route.ts` (all 88 lines) and `apps/web/src/server/handlers/export/route.ts` (lines 1 to 73, the deck export, the only export read); everything stated as stored is read from the schema, and no export of highlights or citations exists in the files read.
- **Baseline:** `[ ]` no citation code and no author, year or page data exist (read); the source table holds a title, an address, a kind and dates; the first version can give the plain title line only.
- **Arabic and RTL:** Author names and titles in Arabic are stored and printed as typed; the line keeps each name in its own direction by isolating each field (a bidi isolate around author and title is proposed and needs a visual test).

### RWF-006 Literature note from a source

- **Parent / sub-features:** RWF-000, area 02.
- **What it does:** Each source can have one literature note: a page that links to the source, holds the summary, the key quotes and the user's own thoughts, with the quotes pulled from highlights.
- **Rules and edge cases:**
  1. The note is created in one action with a template that includes a link to the source and a summary heading.
  2. Kept highlights can be inserted as quote blocks with a backlink, in one action.
  3. The note records the citation line at the time of writing and shows a warning when the citation changes later.
  4. Deleting the source keeps the literature note and marks the link broken.
  5. The note is a normal page, editable and linkable from anywhere.
- **Data:** page rows with `source_id` on the page record.
- **API and events:** `POST /api/sources/:id/literature-note`.
- **UI:** source panel with "open note" and "insert highlights".
- **Repo placement:** `packages/core/src/citations/literature-note.ts` (new), tests `packages/core/tests/literature-note.test.ts` (new).
- **Dependencies:** RWF-004, ANN-001, area 02.
- **Acceptance:**
  - [ ] The note is created with the template.
  - [ ] Kept highlights insert as quote blocks with backlinks.
  - [ ] A changed citation shows a warning.
  - [ ] Deleting the source keeps the note.
- **Test plan:** e2e create and insert, unit on the warning rule, manual.
- **Sources:** our design; the concept of a literature note is our own naming, not a vendor feature.
- **Baseline:** `[ ]` no literature note exists.
- **Arabic and RTL:** quote blocks keep the source direction inside an Arabic note and the backlink label is translated.

### RWF-007 Synthesis page across several sources

- **Parent / sub-features:** RWF-006, area 05.
- **What it does:** A synthesis page collects quotes from several sources under user headings, with each quote keeping its source backlink and citation.
- **Rules and edge cases:**
  1. Adding a quote to a synthesis page keeps the original highlight id and shows the source.
  2. A quote already on the page is marked and cannot be added twice.
  3. Removing a quote from the synthesis does not delete the highlight.
  4. The page lists its sources in a footer with citation lines.
  5. A synthesis page with more than 20 sources warns about readability, not about a limit.
- **Data:** quote blocks with `highlight_id` references.
- **API and events:** `POST /api/pages/:id/quotes`.
- **UI:** source panel action "add to synthesis" with a page picker.
- **Repo placement:** `packages/core/src/citations/synthesis.ts` (new), tests `packages/core/tests/synthesis.test.ts` (new).
- **Dependencies:** RWF-006, ANN-001.
- **Acceptance:**
  - [ ] A quote keeps its highlight id and source.
  - [ ] Duplicate adds are refused.
  - [ ] Removing a quote keeps the highlight.
  - [ ] The footer lists the sources.
- **Test plan:** e2e build a synthesis of 5 sources, unit on duplicates, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no synthesis page exists.
- **Arabic and RTL:** quotes keep their direction and headings follow the page language.

### RWF-008 Reading review: questions from a source

- **Parent / sub-features:** RWF-000, area 10.
- **What it does:** After a fragment or a chapter, the user can generate review questions from the text, and accepted questions become cards with the source attached.
- **Rules and edge cases:**
  1. Candidate sentences come from `extractHighlightCandidates`, and a question shape is built locally.
  2. A model generated question is available only when the user enabled it, and the prompt shows the text that will be sent.
  3. Every generated question shows its source sentence and can be edited.
  4. At most 10 questions are proposed per fragment.
  5. A rejected question is remembered for that fragment and not proposed again.
- **Data:** card rows with `source_id` and `source_fragment`.
- **API and events:** `POST /api/cards/from-source`.
- **UI:** question list with accept, edit and reject.
- **Repo placement:** `packages/core/src/reading/questions.ts` (new), tests `packages/core/tests/reading-questions.test.ts` (new).
- **Dependencies:** RWF-001, area 10.
- **Acceptance:**
  - [ ] Questions show their source sentence.
  - [ ] Model generation needs an explicit enable.
  - [ ] The cap of 10 is enforced.
  - [ ] Rejected questions do not return.
- **Test plan:** unit on the builder, e2e accept flow, manual.
- **Sources:** our design; no model provider is a required dependency.
- **Baseline:** `[ ]` no question generation exists.
- **Arabic and RTL:** Arabic questions keep the source sentence direction and the card front follows the deck language.

### RWF-009 Reading inbox: read later with a reason

- **Parent / sub-features:** RWF-000, RDG-007.
- **What it does:** Anything can be saved to read later with an optional reason, and the queue sorts by reason so a user can clear "for this week" items first.
- **Rules and edge cases:**
  1. Reasons are a fixed short list: this week, reference, course, fun.
  2. The list is not editable per account, so sorting stays predictable.
  3. An item with no reason sorts last.
  4. The queue shows the count per reason.
  5. Clearing a reason keeps the item in the queue.
- **Data:** `reading_queue.reason` enum.
- **API and events:** `PATCH /api/reading/queue/:id`.
- **UI:** reason chips on the save action and grouping in the queue.
- **Repo placement:** `packages/core/src/reading/inbox.ts` (new), tests `packages/core/tests/reading-inbox.test.ts` (new).
- **Dependencies:** RDG-007.
- **Acceptance:**
  - [ ] Four reasons are offered.
  - [ ] Items without a reason sort last.
  - [ ] Counts per reason show.
  - [ ] Clearing a reason keeps the item.
- **Test plan:** unit on sorting, e2e save with a reason, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no reading inbox exists.
- **Arabic and RTL:** reason labels are translated and the chips mirror.

### RWF-010 Search across reading material and annotations

- **Parent / sub-features:** RWF-000, ANN-011.
- **What it does:** One search covers book text, article text, PDF text, transcripts, highlights and notes, and results open at the exact position.
- **Rules and edge cases:**
  1. Results are grouped by kind with a count per group.
  2. A result shows a snippet with the match marked and the source title.
  3. Opening a text result jumps to the fragment or chapter position; a PDF result jumps to the page and word.
  4. Arabic normalization is shared with area 13.
  5. A search over 500,000 words returns the first page of results within 500 ms (proposal).
- **Data:** a unified index built from the sources above.
- **API and events:** `GET /api/search?kinds=book,article,pdf,transcript,annotation`.
- **UI:** grouped results with a filter row.
- **Repo placement:** `packages/core/src/search/unified.ts` (new), tests `packages/core/tests/unified-search.test.ts` (new).
- **Dependencies:** ANN-011, RDG-002, PDF-002, AUD-002.
- **Acceptance:**
  - [ ] Groups and counts appear.
  - [ ] A PDF result opens at the word.
  - [ ] Arabic normalization applies to all kinds.
  - [ ] The latency budget holds on the fixture.
- **Test plan:** index build test, e2e open per kind, timing test.
- **Sources:** our design.
- **Baseline:** `[ ]` no unified search exists.
- **Arabic and RTL:** snippets keep their direction and the match marker does not break shaping.

### RWF-011 Reading list import from a browser bookmarks file

- **Parent / sub-features:** RWF-009, area 15.
- **What it does:** A browser bookmarks export imports into the reading queue as links, with duplicates skipped and folders turned into reasons.
- **Rules and edge cases:**
  1. The import reads the standard bookmarks HTML format and extracts URL, title and folder.
  2. Duplicates are detected by normalized URL from CLP-007.
  3. Folder names map to the four reasons when they match by name, otherwise items get no reason.
  4. The import reports counts: added, skipped duplicates, failed.
  5. Nothing is fetched during import; titles come from the file.
- **Data:** reading queue rows with `url` and no document until opened.
- **API and events:** `POST /api/reading/import-bookmarks`.
- **UI:** import dialog with a file picker and a result summary.
- **Repo placement:** `packages/core/src/reading/bookmarks.ts` (new), tests `packages/core/tests/bookmarks-import.test.ts` (new).
- **Dependencies:** RWF-009, CLP-007.
- **Acceptance:**
  - [ ] URL, title and folder are read.
  - [ ] Duplicates are skipped by normalized URL.
  - [ ] The summary reports three counts.
  - [ ] No network fetch happens during import.
- **Test plan:** fixture files from 3 browsers, unit on the parser, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no bookmarks import exists.
- **Arabic and RTL:** Arabic bookmark titles import as UTF-8 and render with their direction.

### RWF-012 Reading notes review with spaced repetition

- **Parent / sub-features:** RWF-008, ANN-007.
- **What it does:** Literature notes and synthesis pages can be reviewed as cards that ask the user to recall the key idea, and the review schedule is the normal card schedule.
- **Rules and edge cases:**
  1. A note becomes a card with the heading as the front and the first kept quote as the back.
  2. The card links to the note and to the source.
  3. The schedule uses the existing scheduler, with no separate reading schedule.
  4. Suspending the card does not affect the note.
  5. Deleting the note asks about the card.
- **Data:** card rows with `note_page_id`.
- **API and events:** `POST /api/cards/from-note`.
- **UI:** note action "review this note" and a card preview.
- **Repo placement:** `packages/core/src/reading/note-review.ts` (new), tests `packages/core/tests/note-review.test.ts` (new).
- **Dependencies:** RWF-006, area 10.
- **Acceptance:**
  - [ ] The card uses the heading and first kept quote.
  - [ ] The card links to the note and source.
  - [ ] The normal scheduler is used.
  - [ ] Deleting the note asks about the card.
- **Test plan:** e2e create and review, unit on the card builder, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no note review exists.
- **Arabic and RTL:** the card front and back follow the note direction and the deck language setting.
