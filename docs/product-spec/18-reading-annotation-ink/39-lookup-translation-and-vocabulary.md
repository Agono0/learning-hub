# 18.39 Lookup, translation and vocabulary

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/reading/learning-mode.ts` exists and the import graph reaches it; `packages/core/tests/learning-mode.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover dictionary lookup, translation, word speech, vocabulary, word notes, search, learning mode and privacy. Core reading is 18.4.

### LKP-001 Dictionary lookup

- **Parent / sub-features:** LKP-000 lookup. Children LKP-002 to LKP-008.
- **What it does:** A selected word opens a definition from a free offline dictionary or the user's glossary first.
- **Rules and edge cases:**
  1. Order: glossary, offline dictionary, none.
  2. No network lookup unless the user taps online.
  3. Language chosen from the text.
  4. The popover has save to glossary.
  5. Missing dictionary says so.
  6. Dictionary data licence must be open (choice unverified).
- **Data:** dictionary files.
- **API and events:** none.
- **UI:** a popover.
- **Repo placement:** `packages/core/src/reading/lookup.ts` (new), tests `packages/core/tests/lookup.test.ts` (new)
- **Dependencies:** CIT-004, TCH-005
- **Acceptance:**
  - [ ] Glossary first.
  - [ ] Offline.
  - [ ] Save to glossary.
  - [ ] Missing states.
- **Test plan:** unit.
- **Sources:** dictionary source and licence open (unverified).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/lookup.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic root and form lookup quality unverified.

### LKP-002 Translate selection

- **Parent / sub-features:** LKP-001.
- **What it does:** A selection can be translated by an on device engine where available, with a label saying machine translation.
- **Rules and edge cases:**
  1. Label says machine translation.
  2. No text leaves the device without consent.
  3. Language pair chosen.
  4. Result can be saved as a note.
  5. Unsupported pairs say so.
  6. Original stays visible.
- **Data:** none.
- **API and events:** none.
- **UI:** a popover.
- **Repo placement:** `packages/core/src/reading/translate.ts` (new), tests `packages/core/tests/translate.test.ts` (new)
- **Dependencies:** LKP-001
- **Acceptance:**
  - [ ] Label.
  - [ ] No upload without consent.
  - [ ] Save as note.
  - [ ] Original visible.
- **Test plan:** manual.
- **Sources:** on device translation support differs (unverified).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/translate.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic pairs support unverified.

### LKP-003 Pronunciation and read aloud for words

- **Parent / sub-features:** LKP-001.
- **What it does:** A word can be read aloud by the OS voice from the popover.
- **Rules and edge cases:**
  1. OS voice only.
  2. Language from the text.
  3. Speed follows TTS setting.
  4. Fails with a note if no voice exists.
  5. No audio file stored.
  6. Keyboard shortcut.
- **Data:** none.
- **API and events:** none.
- **UI:** a speak button.
- **Repo placement:** `packages/core/src/reading/word-speak.ts` (new), tests `packages/core/tests/word-speak.test.ts` (new)
- **Dependencies:** CIT-005
- **Acceptance:**
  - [ ] OS voice.
  - [ ] Language.
  - [ ] Fail note.
  - [ ] Keyboard.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/word-speak.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LKP-004 Lookup history and vocabulary list

- **Parent / sub-features:** LKP-001.
- **What it does:** Looked up words collect in a vocabulary list with context sentences.
- **Rules and edge cases:**
  1. Context stored.
  2. List is private.
  3. Export CSV.
  4. Feeds review on request.
  5. Delete all.
  6. Dedupe by folded word.
- **Data:** `vocab`, migration `079` (placeholder).
- **API and events:** none.
- **UI:** a vocabulary page.
- **Repo placement:** `packages/core/src/reading/vocab.ts` (new), tests `packages/core/tests/vocab.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Context stored.
  - [ ] Export.
  - [ ] Feeds review.
  - [ ] Dedupe.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/vocab.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** dedupe uses the Arabic fold.

### LKP-005 Footnote-style notes on words

- **Parent / sub-features:** LKP-001.
- **What it does:** A short note can attach to a word, shown as a small mark.
- **Rules and edge cases:**
  1. Attach to a range.
  2. Mark is a symbol plus label.
  3. Notes show in the list.
  4. Tap shows popover.
  5. Export includes.
  6. Works in PDF and EPUB.
- **Data:** annotation kind.
- **API and events:** none.
- **UI:** a word note.
- **Repo placement:** `packages/core/src/reading/word-note.ts` (new), tests `packages/core/tests/word-note.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Attach.
  - [ ] Mark labeled.
  - [ ] In list.
  - [ ] Export.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/word-note.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LKP-006 Search in the glossary and vocabulary

- **Parent / sub-features:** LKP-001.
- **What it does:** A single search covers glossary terms and vocabulary.
- **Rules and edge cases:**
  1. Fold search.
  2. Filters by source document.
  3. Open the context.
  4. Counts.
  5. Offline.
  6. Keyboard.
- **Data:** index.
- **API and events:** none.
- **UI:** a search view.
- **Repo placement:** `packages/core/src/reading/vocab-search.ts` (new), tests `packages/core/tests/vocab-search.test.ts` (new)
- **Dependencies:** CHR-005
- **Acceptance:**
  - [ ] Fold.
  - [ ] Filters.
  - [ ] Open context.
  - [ ] Offline.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/vocab-search.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic fold.

### LKP-007 Language learning mode

- **Parent / sub-features:** LKP-001.
- **What it does:** A mode shows unknown words differently and counts them per document.
- **Rules and edge cases:**
  1. User marks words known.
  2. Unknown words are underlined by style.
  3. Counts per document.
  4. No difficulty claims.
  5. Export unknown list.
  6. Mode per document.
- **Data:** known words.
- **API and events:** none.
- **UI:** a mode toggle.
- **Repo placement:** `packages/core/src/reading/learning-mode.ts` (new), tests `packages/core/tests/learning-mode.test.ts` (new)
- **Dependencies:** LKP-004
- **Acceptance:**
  - [ ] Mark known.
  - [ ] Underline style.
  - [ ] Counts.
  - [ ] Export.
- **Test plan:** unit.
- **Sources:** no readability scoring promised.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/learning-mode.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LKP-008 Lookup privacy

- **Parent / sub-features:** LKP-001.
- **What it does:** Lookups are local by default and any online step is explicit and documented.
- **Rules and edge cases:**
  1. Default offline.
  2. Online needs a tap and a notice.
  3. No history sent.
  4. Setting to disable online.
  5. Privacy page lists the call.
  6. A network test shows no calls offline mode.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a setting.
- **Repo placement:** `packages/core/src/reading/lookup-privacy.ts` (new), tests `packages/core/tests/lookup-privacy.test.ts` (new)
- **Dependencies:** CHR-007
- **Acceptance:**
  - [ ] Default offline.
  - [ ] Explicit online.
  - [ ] Setting.
  - [ ] Network test.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/lookup-privacy.ts`, `packages/core/src/reading/lookup.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
