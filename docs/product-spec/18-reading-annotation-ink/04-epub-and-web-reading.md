# 18.4 EPUB and web reading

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
- **Baseline:** `[ ]` no reader exists.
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
- **What it does:** A saved web article opens in a clean reader view with images, captions and code blocks preserved, and a link back to the original.
- **Rules and edge cases:**
  1. The reader uses the stored markdown from the clip, not a refetch of the page.
  2. Images are shown from storage or from the reference, with the retention stated on the item.
  3. A partial clip shows the partial notice at the top of the article.
  4. The original URL is always shown and opens in the system browser.
  5. Code blocks keep monospace and do not wrap unless the user asks.
- **Data:** none beyond the clip.
- **API and events:** none.
- **UI:** article view with a header line (site, date, original link).
- **Repo placement:** `apps/web/src/components/ArticleReader.tsx` (new), tests `apps/web/tests/article-reader.test.ts` (new).
- **Dependencies:** CLP-002, RDG-002.
- **Acceptance:**
  - [ ] The reader renders stored markdown without a network call.
  - [ ] A partial clip shows its notice.
  - [ ] The original link is present.
  - [ ] Code blocks keep monospace.
- **Test plan:** e2e with the network disabled, manual with 3 saved articles.
- **Sources:** our design; the clip storage path is defined in CLP-002.
- **Baseline:** `[ ]` no article reader exists.
- **Arabic and RTL:** an Arabic article renders right to left with the header line mirrored.

### RDG-005 Text to speech for reading

- **Parent / sub-features:** RDG-000, A11-003.
- **What it does:** The reader can speak the current chapter or article with the system voice, highlighting the sentence being read, with speed and voice choice.
- **Rules and edge cases:**
  1. Speech uses the system voice by default; no audio leaves the device.
  2. Sentence highlighting follows the spoken position and scrolls to keep it visible.
  3. Speed range is 0.75x to 2x and the choice persists.
  4. Arabic uses an Arabic voice when one is installed; otherwise the control is disabled with the reason.
  5. Speech pauses on a call, on a screen lock and when the app backgrounds, and resumes only on an explicit action.
  6. Reading position advances with speech so a spoken chapter updates progress.
- **Data:** none; preferences per device.
- **API and events:** platform speech APIs through `apps/web/src/platform/shims/speech.ts` (new).
- **UI:** play, pause, speed and voice controls in the reader toolbar.
- **Repo placement:** `apps/web/src/components/ReaderTts.tsx` (new), tests `apps/web/tests/reader-tts.test.ts` (new).
- **Dependencies:** RDG-002, A11-003.
- **Acceptance:**
  - [ ] Sentence highlighting follows speech.
  - [ ] A missing Arabic voice disables the control with a reason.
  - [ ] Speech pauses on lock and does not auto-resume.
  - [ ] Progress advances with speech.
- **Test plan:** device test on 3 platforms, manual with an Arabic book, unit on the position mapping.
- **Sources:** our design; voice availability per platform is `[unverified]`.
- **Baseline:** `[ ]` no speech path exists.
- **Arabic and RTL:** the Arabic voice and sentence highlighting are tested on each platform and marked `[unverified]` until run.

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
- **What it does:** Selection in any reader offers copy, quote with citation, highlight and share, and the copied quote carries its source line.
- **Rules and edge cases:**
  1. "Copy quote" puts the quote, the title and the page or chapter on separate lines.
  2. A share of a quote creates a text share with the same source line, never a link to a private item.
  3. Selection across a page break in a PDF joins with a single space and a note that it spans pages.
  4. Selection inside a code block copies with monospace preserved.
  5. A selection longer than 2,000 characters offers "copy all" and "copy first 2,000" (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** selection menu with four actions.
- **Repo placement:** `apps/web/src/ui/SelectionMenu.tsx` (new), tests `apps/web/tests/selection-menu.test.ts` (new).
- **Dependencies:** RDG-002, ANN-001.
- **Acceptance:**
  - [ ] A copied quote includes the source line.
  - [ ] A shared quote never links to a private item.
  - [ ] A cross page selection is joined with a note.
  - [ ] Code selection keeps monospace.
- **Test plan:** clipboard test in a headless browser, manual on device.
- **Sources:** our design.
- **Baseline:** `[ ]` no selection menu exists.
- **Arabic and RTL:** the copied quote keeps logical order and the source line follows the document language.
