# 18.24 Citation, glossary, listening and display

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/ingest.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover citing passages, metadata, glossary, read aloud, display options and annotated export. Annotation review is 18.22.

### CIT-001 Cite a passage

- **Parent / sub-features:** CIT-000 citation. Children CIT-002 to CIT-008.
- **What it does:** A user can copy a passage with a formatted citation from the document's metadata.
- **Rules and edge cases:**
  1. Citation uses title, author, year and page label from metadata.
  2. Missing fields are left out, never invented.
  3. Formats offered: plain, APA like and MLA like, labeled like to avoid claiming exactness.
  4. Copy puts text and citation on the clipboard.
  5. The passage is limited by a setting to avoid whole page copy.
  6. The page label follows PGM-008.
- **Data:** metadata fields.
- **API and events:** none.
- **UI:** a cite action in the selection menu.
- **Repo placement:** `packages/core/src/reading/cite.ts` (new), tests `packages/core/tests/cite.test.ts` (new)
- **Dependencies:** PGM-008, ANN-001
- **Acceptance:**
  - [ ] Missing fields stay empty.
  - [ ] Three formats offered.
  - [ ] Page label is correct.
  - [ ] Limit setting works.
- **Test plan:** unit on format output.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/cite.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic names are not reordered; the format notes this is plain.

### CIT-002 Metadata editing

- **Parent / sub-features:** CIT-001.
- **What it does:** A document's title, author and year can be edited, with a note on where each value came from.
- **Rules and edge cases:**
  1. Source is one of file, detected, user.
  2. User edits win over detected values.
  3. Detected values are labeled.
  4. A reset to detected is possible.
  5. Edits sync.
  6. Fields are plain text with limits.
- **Data:** document metadata.
- **API and events:** `PATCH /api/reading/docs/:id/meta`.
- **UI:** a metadata form.
- **Repo placement:** `packages/core/src/reading/meta.ts` (new), tests `packages/core/tests/meta.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Source is shown.
  - [ ] User wins.
  - [ ] Reset works.
  - [ ] Syncs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/meta.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CIT-003 Reference list from a notebook

- **Parent / sub-features:** CIT-001.
- **What it does:** A notebook can list all sources cited in it as a reference list in one format.
- **Rules and edge cases:**
  1. Only sources with a citation in the notebook are listed.
  2. Order is alphabetic by author text.
  3. Missing metadata is flagged.
  4. Export is Markdown.
  5. Duplicates are merged by document id.
  6. The list updates on request, not silently.
- **Data:** derived.
- **API and events:** none.
- **UI:** a references action.
- **Repo placement:** `packages/core/src/reading/references.ts` (new), tests `packages/core/tests/references.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Only cited sources listed.
  - [ ] Missing flagged.
  - [ ] Markdown export.
  - [ ] Updates on request.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/references.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic and Latin sources sort in separate groups; the order rule is stated.

### CIT-004 Glossary of terms from highlights

- **Parent / sub-features:** CIT-001.
- **What it does:** Selected terms with their definitions form a glossary per document or course.
- **Rules and edge cases:**
  1. A term and its definition link to a highlight.
  2. Terms are unique per document by folded text.
  3. The glossary sorts alphabetically in the language of the term.
  4. Terms can feed review prompts through RPI.
  5. Export as CSV and Markdown.
  6. Deleting the highlight asks about the term.
- **Data:** `glossary_terms`, migration `066` (placeholder).
- **API and events:** event `reading.term_added`.
- **UI:** a glossary page.
- **Repo placement:** `packages/core/src/reading/glossary.ts` (new), tests `packages/core/tests/glossary.test.ts` (new)
- **Dependencies:** RPI-001, ANN-001
- **Acceptance:**
  - [ ] Terms are unique.
  - [ ] Feeds review on request.
  - [ ] Exports work.
  - [ ] Delete asks.
- **Test plan:** unit.
- **Sources:** `packages/core/src/study-plan.ts` (verified) for study plan ties.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/glossary.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic terms fold diacritics for uniqueness only.

### CIT-005 Text to speech reading

- **Parent / sub-features:** CIT-001.
- **What it does:** The OS voice reads the document aloud with a highlight following the words and basic controls.
- **Rules and edge cases:**
  1. Only on device OS voices are used by our code.
  2. Controls: play, pause, speed from 0.75 to 2 times, skip sentence.
  3. The reading highlight is distinct from annotation highlights.
  4. Reading pauses when the app leaves the foreground unless audio mode is on.
  5. Annotations are skipped by default.
  6. Language is picked from the text, with a manual override.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a player bar.
- **Repo placement:** `packages/core/src/reading/tts.ts` (new), tests `packages/core/tests/tts.test.ts` (new)
- **Dependencies:** RDG-001, AUD-001
- **Acceptance:**
  - [ ] Highlight follows words.
  - [ ] Speed range holds.
  - [ ] Annotations skipped by default.
  - [ ] Language override works.
- **Test plan:** mock voice test, manual.
- **Sources:** existing TTS id family TTS-* in other folders (grep before build); no paid voice service.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/studio/ReadAloudPanel.tsx`, `packages/core/src/reading/tts.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic voice depends on the installed OS voice; if missing the control says so.

### CIT-006 Dyslexia friendly reading display

- **Parent / sub-features:** CIT-001.
- **What it does:** Reading display options: font choice, line spacing, letter spacing and column width, with a warm background.
- **Rules and edge cases:**
  1. Options are local prefs applied to reflowable text only.
  2. Fonts are from the system or open licensed fonts we ship (licence check is open, unverified).
  3. Line spacing 1.0 to 2.0 and width 40 to 80 characters (proposal).
  4. A preview shows the change.
  5. Fixed layout PDFs get a note that options do not apply.
  6. Settings sync across devices by choice.
- **Data:** `reading_display` prefs.
- **API and events:** none.
- **UI:** a display panel.
- **Repo placement:** `packages/core/src/reading/display.ts` (new), tests `packages/core/tests/display.test.ts` (new)
- **Dependencies:** MAG-002
- **Acceptance:**
  - [ ] Options apply to reflow text.
  - [ ] PDF gets a note.
  - [ ] Preview shows.
  - [ ] Sync is a choice.
- **Test plan:** visual check.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/display.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic gets its own font and spacing options; no Latin only fonts are applied to Arabic.

### CIT-007 Annotation export to PDF and EPUB

- **Parent / sub-features:** CIT-001.
- **What it does:** A document can be exported with its annotations as a flattened PDF or as a notes only file.
- **Rules and edge cases:**
  1. Flattened PDF burns highlights and ink into the file.
  2. The original file is never changed.
  3. EPUB export is notes only and not a rewritten book.
  4. Large documents export in the background.
  5. Hidden layers follow LYR-005 choice.
  6. Export names include the document title.
- **Data:** none.
- **API and events:** `POST /api/reading/docs/:id/export`.
- **UI:** an export dialog.
- **Repo placement:** `packages/core/src/reading/annotated-export.ts` (new), tests `packages/core/tests/annotated-export.test.ts` (new)
- **Dependencies:** INX-002, ARV-008
- **Acceptance:**
  - [ ] Original unchanged.
  - [ ] Flatten burns layers.
  - [ ] Hidden choice respected.
  - [ ] Background for large files.
- **Test plan:** unit and manual.
- **Sources:** `packages/core/src/ingest.ts` (verified) for the original file handling.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/annotated-export.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CIT-008 Reading evidence and honesty notes

- **Parent / sub-features:** CIT-001.
- **What it does:** Each reading feature lists what is verified in the repo and what is still open, in one table in the folder index.
- **Rules and edge cases:**
  1. The table lists id, state and evidence file.
  2. Unverified items say unverified.
  3. No feature is marked baseline without a file read.
  4. The table is updated with each batch.
  5. It is generated from the entries where possible.
  6. It is not shown to users.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/evidence.ts` (new), tests `packages/core/tests/evidence.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Table exists.
  - [ ] Generated from entries.
  - [ ] No unread file is cited.
  - [ ] Updated per batch.
- **Test plan:** script check.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
