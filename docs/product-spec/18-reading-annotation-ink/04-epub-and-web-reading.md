# 18.4 EPUB and web reading

**Baseline recheck, 2026-12-05, main 02520e002e:** 1 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/app/reading/page.tsx` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/ingest.ts` already extracts EPUB bytes (`extractEpubBytes`) and article HTML (`extractArticleFromHtml`) with the bounded scanner limits `MAX_CHAPTER_HTML_CHARS` 4 MB and `MAX_ARTICLE_HTML_CHARS` 8 MB (verified). These entries build the reader on top of those functions. Research: `../research/obsidian-inventory-14-web-clipper.md` sections 5 and 6 (reader view and templates, docs only).

### RDG-001 EPUB import and chapter model

- **Parent / sub-features:** RDG-000 reading. Children RDG-002 reader view, RDG-003 typography.
- **What it does:** An EPUB imports into chapters with titles, order and content, and the reader shows one chapter at a time with a table of contents.
- **Rules and edge cases:**
  1. Import uses `extractEpubBytes` and keeps chapter order from the spine, not from the file listing.
  2. A chapter over `MAX_CHAPTER_HTML_CHARS` is refused with the limit named and the chapter title.
  3. A book with no table of contents builds one from headings, with a note.
  4. A DRM protected EPUB is refused with a clear message and nothing is imported.
  5. Images are extracted and stored with the chapter, with a size cap per image.
  6. Import records the book title, author, language and identifier when present.
- **Data:** `books(id, title, author, language, identifier, added_at)` and `book_chapters(book_id, idx, title, html, bytes)` in migration `040` (placeholder).
- **API and events:** `POST /api/books/import`; event `book.imported`.
- **UI:** import dialog with progress per chapter, and a library entry.
- **Repo placement:** `packages/core/src/ingest.ts` (existing), `packages/core/src/reading/epub.ts` (new), page `apps/web/app/library/page.tsx` (new), tests `packages/core/tests/epub-import.test.ts` (new).
- **Dependencies:** RDG-002, area 15 import.
- **Acceptance:**
  - [ ] Chapter order follows the spine.
  - [ ] An oversize chapter is refused with its title and the limit.
  - [ ] A book without a table of contents gets a built one with a note.
  - [ ] A DRM book is refused clearly.
- **Test plan:** fixtures for 4 book shapes, unit on order, manual import of a real book.
- **Sources:** our design; `extractEpubBytes` and the scanner limits are verified code.
- **Baseline:** `[~]` `extractEpubBytes` exists; storage and reader are `[ ]`.
- **Arabic and RTL:** an Arabic book sets chapter direction from its language metadata, and the table of contents mirrors.

### RDG-002 Reader view with position memory

- **Parent / sub-features:** RDG-001.
- **What it does:** The reader shows a chapter with comfortable measure, remembers the position per book, and supports next and previous chapter and jump from the contents.
- **Rules and edge cases:**
  1. Position is stored as chapter index plus a fraction of the chapter scroll.
  2. The reader keeps the same position when the font size changes.
  3. Next chapter at the end of a book shows a finished state, not a blank page.
  4. A chapter that fails to render shows the chapter title and a retry.
  5. The reader works offline once the book is imported.
- **Data:** `reading_positions` reused from PDF-001 with `document_id` pointing at the book.
- **API and events:** `PUT /api/books/:id/position`.
- **UI:** reader with a contents drawer, chapter navigation and a progress line.
- **Repo placement:** `apps/web/src/components/BookReader.tsx` (new), tests `apps/web/tests/book-reader.test.ts` (new).
- **Dependencies:** RDG-001.
- **Acceptance:**
  - [ ] Position survives a font size change.
  - [ ] The end of the book shows a finished state.
  - [ ] A render failure shows a retry.
  - [ ] The book reads offline.
- **Test plan:** e2e with a 30 chapter fixture, manual offline read, visual check.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/app/reading/[id]/page.tsx`, `apps/web/src/server/handlers/reader/documents/[id]/position/route.ts`, `apps/web/src/ui/ReadingSourceView.tsx`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no reader exists.
- **Arabic and RTL:** the contents drawer opens from the reading start side, and the progress line fills from that side too.

### RDG-003 Typography controls for reading

- **Parent / sub-features:** RDG-001, A11-009.
- **What it does:** Font family, size, line height, measure, justification and theme are adjustable per reader, and Arabic gets its own defaults.
- **Rules and edge cases:**
  1. Size range is 14 to 32 px in steps of 1; line height 1.2 to 2.0.
  2. Measure is capped at 75 characters per line regardless of window width.
  3. Justification is off by default; when on, hyphenation is off for Arabic.
  4. Arabic defaults use a larger line height than Latin to fit diacritics.
  5. Controls live in a panel that does not cover the text being read.
  6. Settings are per device and apply to EPUB and PDF text view.
- **Data:** `reader_prefs(device_id, font, size, line_height, measure, justify, theme)`.
- **API and events:** none.
- **UI:** typography panel with live preview.
- **Repo placement:** `apps/web/src/components/ReaderSettings.tsx` (new), tests `apps/web/tests/reader-typography.test.ts` (new).
- **Dependencies:** RDG-002, A11-009.
- **Acceptance:**
  - [ ] Measure never exceeds 75 characters.
  - [ ] Arabic line height default is larger than the Latin default.
  - [ ] The panel never covers the current paragraph.
  - [ ] Settings apply to both readers.
- **Test plan:** visual checks at 4 sizes in both languages, unit on the measure cap, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no typography controls exist.
- **Arabic and RTL:** hyphenation is disabled for Arabic and the justification rule is stated for both directions.

### RDG-004 Saved web articles in reader mode

- **Parent / sub-features:** RDG-000, CLP-002.
- **What it does:** How saved articles are shown today. The reading page shows a source one fragment at a time through the shared Markdown component; the clean article view with a link back is not there yet.
- **Rules and edge cases:**
  1. Verified: the reading page renders each fragment's text with `<Markdown>` inside a box with `max-height: 48vh`, vertical scroll and 14 px text (`text-sm leading-relaxed`); an article is read fragment by fragment with 'Next fragment' and 'Finish source', not as one scrolling page.
  2. Verified in `Markdown.tsx`: GFM (tables, task lists, strikethrough, autolinks) and math through KaTeX; raw HTML is not rendered (react-markdown's default), so a clip cannot inject markup or scripts.
  3. Verified: every block (paragraph, list item, headings 1 to 6, quote, table cell) gets `dir=auto`, so an Arabic paragraph inside an English article renders right to left and aligns right, and the reverse.
  4. Verified in `globals.css`: code blocks (`pre`) scroll sideways (`overflow-x: auto`) and do not wrap, with 13 px text and 12 px padding; tables are `display: block` with horizontal scroll; this already matches the old rule 5 (code does not wrap).
  5. Verified: the stored text comes from the ingest, so the reader does not refetch the page (old rule 1 holds); images appear only if the markdown holds an image link, and nothing states where the image comes from or for how long; the old rule 2 (retention stated on the item) is `[ ]`.
  6. Verified gap: no link back to the original URL appears in the fragment box (the source row was not read in full here, unverified); no partial clip notice was found by grep.
  7. Rule: the article view shows a header with the title, the original address as text (shown in full and as a link that opens in a new tab with `rel=noopener noreferrer`), the saved date and the reading time estimate (words / 200 per minute, proposal).
  8. Rule: a partial or short clip shows 'Partial copy: the page text was short' at the top.
  9. Rule: an image link to another site is loaded only after the user taps 'Show images' once per article (privacy: no request to a third party on open), proposal.
  10. Rule: a fragment box has a 'Read whole article' view without the 48vh limit, because a nested scroll area is hard for keyboard and screen reader users.
- **Data:** Source fields used today: fragment text, position, `done`; proposed `showImages` flag per source.
- **API and events:** `PATCH` source position (exists, named in the page); no new API.
- **UI:** Article header, fragment box, a full page view, a Show images button.
- **Repo placement:** `apps/web/src/components/ArticleReader.tsx` (new), tests `apps/web/tests/article-reader.test.ts` (new).
- **Dependencies:** CLP-002, RDG-002.
- **Acceptance:**
  - [ ] The article header shows the original address as text and as a safe link.
  - [ ] A raw html tag in the markdown is shown as text, not rendered.
  - [ ] An Arabic paragraph in an English article is right to left.
  - [ ] A code block scrolls sideways and does not wrap.
  - [ ] Images from other sites are not requested until the user taps Show images.
  - [ ] A short clip shows the partial notice.
- **Test plan:** Tests (new, `apps/web/tests/reader-article-view.test.tsx`; none by that name): `raw_html_not_rendered` (a script tag stays text), `block_dir_auto_on_p_li_h1_td` (renders each and checks `dir`), `arabic_paragraph_dir_rtl_resolved`, `code_block_overflow_x_auto_not_wrap` (computed style), `table_block_scroll`, `math_dollar_rendered_katex`, `original_url_link_rel_noopener`, `images_not_requested_before_tap`, `partial_notice_on_short_clip`, `read_whole_article_no_max_height`; manual: a 3000 word article on a phone.
- **Sources:** `apps/web/app/reading/page.tsx` (lines 735 to 775 and greps over 1458 lines), `apps/web/src/ui/Markdown.tsx` (all 55 lines), `apps/web/src/lib/speech.ts` (all lines) and `apps/web/app/globals.css` (lines 860 to 870), read.
- **Baseline:** `[~]` the Markdown rendering (GFM, math, no raw html, automatic direction, scrolling code) and fragment reading exist (verified by reading, not run); the header with the original link, partial notice, image consent and whole article view are `[ ]`.
- **Arabic and RTL:** Block direction is automatic (verified); the header texts need Arabic; the original address stays left to right in an isolate.

### RDG-005 Text to speech for reading

- **Parent / sub-features:** RDG-000, A11-003.
- **What it does:** Text to speech. The app has a small speak helper used on the review page; the reader has no speech, no sentence highlight and no speed control.
- **Rules and edge cases:**
  1. Verified in `speech.ts`: `speak(text, lang?)` uses the Web Speech API when `speechSynthesis` exists, cancels any speech in progress first, cuts the text to 600 characters, uses `navigator.language` as the language when none is given and a fixed rate of 1; `stopSpeaking` cancels; every call is a silent no-op when the API is missing or throws.
  2. Verified by grep: the helper is imported only by `AudioDigestCard.tsx` (availability check) and `app/review/page.tsx` (speak), and not by `apps/web/app/reading/page.tsx`, so a reader cannot speak a fragment today (the old text said it could).
  3. Verified: there is no pause, resume, speed, voice choice, sentence boundary event or progress callback in the helper, so highlight following and position update (old rules 2, 3 and 6) need new code.
  4. Verified: the 600 character cut means a long fragment is read only to its first 600 characters with no notice.
  5. Rule: the reader speaks by sentence: split the fragment on sentence ends (period, question mark, exclamation, Arabic question mark and full stop) into chunks of at most 200 characters, speak them in order, and highlight the current chunk using the utterance `boundary` or `start` events; the highlight scrolls into view only if the user has not scrolled away in the last 5 seconds.
  6. Rule: speed choices 0.75, 1, 1.25, 1.5, 2 stored per device; voice defaults to the system voice for the text language; the language comes from the fragment (detected from its first strong character), not only from the interface language.
  7. Rule: if no voice for the language is installed, the control is disabled with 'No voice for Arabic on this device'.
  8. Rule: pause and resume are buttons and keyboard keys; speech stops when the page is hidden (`visibilitychange`) and does not resume by itself.
  9. Rule: speech never leaves the device: only the browser's own speech service is used; if the browser's voice is a network voice, the settings line says 'This voice may send text to your browser vendor' (unverified per browser).
  10. Rule: advancing speech to the next fragment is an explicit setting 'Continue to next fragment' off by default.
- **Data:** Local `tts {rate, voiceUri, continueNext}`; no server data.
- **API and events:** `speechSynthesis`, `SpeechSynthesisUtterance` events (browser); new helper `speakChunks(chunks, {rate, voice, onChunk, onEnd})`.
- **UI:** Play, pause, speed, voice, a highlighted sentence, a disabled state with reason.
- **Repo placement:** `apps/web/src/components/ReaderTts.tsx` (new), tests `apps/web/tests/reader-tts.test.ts` (new).
- **Dependencies:** RDG-002, A11-003.
- **Acceptance:**
  - [ ] A 1500 character fragment is spoken in full (no 600 cut).
  - [ ] The current sentence is highlighted and stays visible.
  - [ ] Speed 1.5 applies to the next chunk.
  - [ ] No Arabic voice disables the control with the reason.
  - [ ] Hiding the tab pauses and does not auto resume.
  - [ ] Continue to next fragment is off by default.
- **Test plan:** Tests (new, `apps/web/tests/reader-tts.test.ts`, with a fake `speechSynthesis`): `split_sentences_english`, `split_sentences_arabic_question_mark`, `chunk_max_200_chars`, `long_text_1500_all_chunks_spoken`, `old_speak_cuts_600_documented`, `highlight_follows_start_event`, `no_scroll_when_user_scrolled_within_5s`, `rate_1_5_on_next_chunk`, `no_voice_disables_with_reason`, `pause_resume_buttons`, `hidden_tab_pauses_no_resume`, `continue_next_default_off`, `api_missing_is_noop`.
- **Sources:** `apps/web/app/reading/page.tsx` (lines 735 to 775 and greps over 1458 lines), `apps/web/src/ui/Markdown.tsx` (all 55 lines), `apps/web/src/lib/speech.ts` (all lines) and `apps/web/app/globals.css` (lines 860 to 870), read.
- **Baseline:** `[~]` the basic speak and stop helper exists (verified by reading, not run); chunking, highlight, speed, voices, pause and the reader wiring are `[ ]`.
- **Arabic and RTL:** Arabic voice choice by detected language; the highlight follows right to left text; the disabled reason needs Arabic text.

### RDG-006 Dictionary lookup on a word

- **Parent / sub-features:** RDG-000.
- **What it does:** Selecting a word offers a definition from a bundled offline dictionary, with the option to save the word as a card.
- **Rules and edge cases:**
  1. The offline dictionary covers English and Arabic headwords, and the file size is stated in settings.
  2. A word not found offers a web search action instead, which opens the browser with the word.
  3. Lookup keeps the sentence as context on the saved card.
  4. Inflected forms resolve to a headword where the dictionary provides a stem.
  5. The lookup popup never covers the word being looked up.
- **Data:** dictionary files in the app bundle (new).
- **API and events:** local only.
- **UI:** lookup popup with definition, context and a save action.
- **Repo placement:** `packages/core/src/reading/dictionary.ts` (new), tests `packages/core/tests/dictionary.test.ts` (new).
- **Dependencies:** RDG-002, area 10.
- **Acceptance:**
  - [ ] An English word resolves offline.
  - [ ] An Arabic word resolves offline.
  - [ ] A miss offers web search.
  - [ ] The popup never covers the word.
- **Test plan:** unit with 100 words per language, manual on device.
- **Sources:** our design; Arabic dictionary research files are governed by area 13 terms notes and are not bundled from those sources.
- **Baseline:** `[ ]` no dictionary exists.
- **Arabic and RTL:** Arabic headwords match with and without diacritics, and the popup mirrors.

### RDG-007 Reading queue across books, articles and PDFs

- **Parent / sub-features:** RDG-000, area 04.
- **What it does:** One queue holds books, articles and PDFs in reading order, with a "currently reading" slot of at most three items.
- **Rules and edge cases:**
  1. The queue is ordered manually and by last activity, with the manual order winning.
  2. At most three items are "currently reading"; adding a fourth asks which to pause.
  3. A finished item leaves the queue and is recorded in the finished list.
  4. A queue item shows progress and an estimated remaining time from the user's own reading speed.
  5. The queue syncs across devices.
- **Data:** `reading_queue(user_id, item_id, position, state, updated_at)`.
- **API and events:** `POST /api/reading/queue`.
- **UI:** queue page with drag handles and a progress line per item.
- **Repo placement:** `packages/core/src/reading/queue.ts` (new), page `apps/web/app/reading/queue/page.tsx` (new), tests `packages/core/tests/reading-queue.test.ts` (new).
- **Dependencies:** RDG-002, PDF-001, RDG-004.
- **Acceptance:**
  - [ ] Manual order wins over last activity.
  - [ ] A fourth current item asks which to pause.
  - [ ] Remaining time uses the user's own speed.
  - [ ] The queue syncs.
- **Test plan:** unit on ordering, e2e add and pause, manual.
- **Sources:** our design; reading-speed estimation is our own measurement.
- **Baseline:** `[ ]` no queue exists.
- **Arabic and RTL:** drag handles and progress mirror; item titles keep their own direction.

### RDG-008 Reading sessions and focus integration

- **Parent / sub-features:** RDG-000, area 08.
- **What it does:** Starting a reading session from the reader begins a focus session with the reading goal, and the session records pages or words read.
- **Rules and edge cases:**
  1. The session start is one tap and inherits the focus duration setting.
  2. Leaving the reader during a session asks whether to pause or end.
  3. Words read are counted from the text layer, not from time.
  4. A session over the goal shows a quiet completion state, not confetti, when the user disabled motion.
  5. Session data feeds the reading statistics entry PDF-012.
- **Data:** focus session rows (existing in area 08) with a `reading_item_id`.
- **API and events:** `POST /api/focus/start` with a reading context.
- **UI:** session bar at the top of the reader with pause and end.
- **Repo placement:** `packages/core/src/focus/` (existing, verify), `apps/web/src/components/ReaderSession.tsx` (new), tests `apps/web/tests/reading-session.test.ts` (new).
- **Dependencies:** RDG-002, area 08.
- **Acceptance:**
  - [ ] Starting from the reader starts a focus session.
  - [ ] Leaving asks to pause or end.
  - [ ] Words come from the text layer.
  - [ ] Motion off shows a static completion.
- **Test plan:** e2e session flow, unit on word counting, manual.
- **Sources:** our design; focus modules exist in area 08.
- **Baseline:** `[ ]` no reading session integration exists.
- **Arabic and RTL:** word counting uses a tokenizer that handles Arabic without spaces inside words, tested with a fixture.

### RDG-009 Offline reading and sync of positions

- **Parent / sub-features:** RDG-000, area 12.
- **What it does:** Imported books and saved articles read offline, positions sync when the connection returns, and a conflict resolves to the furthest position with a note.
- **Rules and edge cases:**
  1. A book is fully offline after import; an article is offline after its images are cached or referenced.
  2. Position writes are local first and queued.
  3. Two devices at different positions resolve to the later timestamp, and the other position is kept as a restore point for 7 days.
  4. A queued position never overwrites a newer one from another device.
  5. Offline annotations are queued with the same rules.
- **Data:** queue entries through the existing sync tables.
- **API and events:** `sync.position` mutation type.
- **UI:** a small note when a position was reconciled, with a restore action.
- **Repo placement:** `packages/db/src/sync.ts` (existing), `packages/core/src/reading/sync.ts` (new), tests `packages/core/tests/reading-sync.test.ts` (new).
- **Dependencies:** RDG-002, area 12.
- **Acceptance:**
  - [ ] A book reads fully offline.
  - [ ] Position conflicts resolve by timestamp.
  - [ ] A restore point is kept for 7 days.
  - [ ] A stale queued write never wins.
- **Test plan:** two device simulation, unit on the merge, manual.
- **Sources:** our design; the existing sync module is the anchor.
- **Baseline:** `[ ]` no reading sync exists.
- **Arabic and RTL:** no direction-specific behavior in the merge.

### RDG-010 Library view for books, articles and PDFs

- **Parent / sub-features:** RDG-000, area 04.
- **What it does:** One library lists books, articles and PDFs with covers, progress, filters and a search, and it opens the right reader per kind.
- **Rules and edge cases:**
  1. Each item shows kind, title, author when known, progress and last opened.
  2. Filters are kind, progress state and tag; they combine.
  3. Search covers title, author and annotation text.
  4. A missing cover shows a generated placeholder from the title initials.
  5. The library is virtualized above 200 items.
- **Data:** `documents` and `books` joined for the list view.
- **API and events:** `GET /api/library?kind=&state=`.
- **UI:** grid and list modes with a filter bar.
- **Repo placement:** `apps/web/app/library/page.tsx` (new), tests `apps/web/tests/library.test.ts` (new).
- **Dependencies:** RDG-001, PDF-001, RDG-004.
- **Acceptance:**
  - [ ] Each kind opens its own reader.
  - [ ] Filters combine.
  - [ ] Search covers annotations.
  - [ ] The list virtualizes above 200 items.
- **Test plan:** e2e with 250 items, unit on filter composition, visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no library exists.
- **Arabic and RTL:** the grid mirrors, and Arabic titles render with their own direction inside a Latin interface.

### RDG-011 Reading goals and gentle limits

- **Parent / sub-features:** RDG-000, area 08.
- **What it does:** A daily reading goal in pages or minutes is optional, shown as a quiet line, and never blocks reading when exceeded or missed.
- **Rules and edge cases:**
  1. The goal is off by default.
  2. Progress shows in the library header and in the Today page.
  3. Missing a goal shows nothing punitive; the streak rule is owned by area 08 and applies only if the user enabled streaks.
  4. A goal in pages uses page-equivalents for EPUB (proposal: 300 words per page).
  5. Changing the goal does not rewrite past days.
- **Data:** `reading_goals(user_id, kind, amount, active)`.
- **API and events:** `PUT /api/reading/goal`.
- **UI:** goal setting row and a quiet progress line.
- **Repo placement:** `packages/core/src/reading/goals.ts` (new), tests `packages/core/tests/reading-goals.test.ts` (new).
- **Dependencies:** PDF-012, area 08.
- **Acceptance:**
  - [ ] The goal is off by default.
  - [ ] Missing a goal shows nothing punitive.
  - [ ] Page equivalents use the stated ratio.
  - [ ] Past days are unchanged by a new goal.
- **Test plan:** unit on progress math, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no reading goal exists.
- **Arabic and RTL:** progress numbers use locale digits and the line mirrors.

### RDG-012 Text selection, copy and quote sharing

- **Parent / sub-features:** RDG-000.
- **What it does:** Text selection in the reader. Today selection is read only on mouse release and is used as input for highlights and the define, simplify and flashcard helpers; copy quote and share do not exist.
- **Rules and edge cases:**
  1. Verified at `reading/page.tsx` line 747: the selection is captured by `onMouseUp` on the fragment box (`window.getSelection()?.toString()`); selection made by touch (long press and drag handles) or by keyboard (Shift plus arrows) does not fire a mouse up, so `selected` stays empty and the buttons say 'Extract highlights (auto)' instead of '(from selection)'.
  2. Verified: the selected text is used by the 'Extract highlight' button and the three helper buttons (define, simplify, flashcard); there is no copy quote, no source line and no share button (old rules 1 and 2 are `[ ]`).
  3. Verified: the selection state is a plain string with no length limit and no position; the same text appearing twice in a fragment cannot be told apart.
  4. Rule: listen to `selectionchange` on the document (debounced 150 ms) and keep the selection only when it lies inside the fragment box, so touch and keyboard selections work; clear it when the fragment changes.
  5. Rule: 'Copy quote' puts on the clipboard: the quote in quotation marks, a new line, then 'Title, section or fragment N' and the original address if there is one; plain text only.
  6. Rule: a selection over 2000 characters offers 'Copy all' and 'Copy first 2000' (proposal number), and the helper buttons cut to 2000 with a notice.
  7. Rule: a code block selection copies as selected, with its line breaks.
  8. Rule: sharing a quote shares text only, never a link to a private item.
  9. Rule: the selection range (fragment id, start and end character offsets) is kept so a highlight lands on the right occurrence.
  10. Rule: the clipboard call is an explicit user action; a failure shows 'Could not copy'.
- **Data:** Component state `selection {text, fragmentId, start, end}`; no stored data until a highlight is saved.
- **API and events:** `document.addEventListener('selectionchange')`, `navigator.clipboard.writeText` (browser).
- **UI:** Selection toolbar near the text with Copy quote, Highlight, Define, Simplify, Flashcard; a source line on copy.
- **Repo placement:** `apps/web/src/ui/SelectionMenu.tsx` (new), tests `apps/web/tests/selection-menu.test.ts` (new).
- **Dependencies:** RDG-002, ANN-001.
- **Acceptance:**
  - [ ] A touch selection and a Shift plus arrow selection both enable the selection buttons.
  - [ ] Copy quote gives quote, title and fragment on separate lines.
  - [ ] A 3000 character selection offers Copy all and Copy first 2000.
  - [ ] The selection clears when the fragment changes.
  - [ ] The same text twice in a fragment keeps its own offsets.
  - [ ] A copy failure shows a message.
- **Test plan:** Tests (new): `selection_via_selectionchange_enabled_buttons` (fails today for touch and keyboard), `selection_outside_box_ignored`, `selection_cleared_on_fragment_change`, `copy_quote_format` ('"text"\nTitle, fragment 3'), `copy_quote_with_original_url_line`, `copy_3000_offers_two_choices`, `helper_buttons_cut_2000_with_notice`, `code_selection_keeps_newlines`, `offsets_for_duplicate_text`, `clipboard_failure_message`, `share_is_text_only`.
- **Sources:** `apps/web/app/reading/page.tsx` (lines 735 to 775 and greps over 1458 lines), `apps/web/src/ui/Markdown.tsx` (all 55 lines), `apps/web/src/lib/speech.ts` (all lines) and `apps/web/app/globals.css` (lines 860 to 870), read.
- **Baseline:** `[~]` mouse selection is captured and feeds highlight extraction and the three helpers (verified by reading, not run); touch and keyboard selection, copy quote, share, offsets and the length rule are `[ ]`.
- **Arabic and RTL:** Quotes use the right quotation marks for the language; the source line keeps its own direction in an isolate.
