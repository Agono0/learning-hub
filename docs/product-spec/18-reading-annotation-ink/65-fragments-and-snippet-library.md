# 18.65 Fragments library

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover a personal library of excerpts, formulas and diagrams reused across notes. Core reading is 18.4.

### FRG-001 Save a fragment

- **Parent / sub-features:** FRG-000 fragments. Children FRG-002 to FRG-008.
- **What it does:** Save a selection or ink region as a reusable fragment with source.
- **Rules and edge cases:**
  1. Text, image, ink.
  2. Source anchor.
  3. Title.
  4. Tags.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/save.ts` (new), tests `packages/core/tests/save.test.ts` (new)
- **Dependencies:** QTA-001
- **Acceptance:**
  - [ ] Source kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/fragments/save.ts`: text, image and ink fragments with the source range kept exactly, a 5000 character limit counted in characters, tags folded and deduplicated, a default title from the first line, and undo by removing the row. An empty text selection and an ink region with no strokes are refused with `empty_selection`; a fragment taken from a document without a source is refused with `missing_source` (an image may be a pasted picture). `[ ]` the save sheet and its undo toast are UI.
- **Arabic and RTL:** no direction-specific behavior. The 16 message keys this module returns are in `packages/core/src/i18n/catalogs/lanes/a18-fragments.ts` in both locales, and the two counting strings (the library count and the delete dialog) use the six Arabic plural categories rather than one form. Text round trips as stored, with no bidi marks added, and the caret is a UTF-16 offset, so an insert never splits a character.

### FRG-002 Fragment library view

- **Parent / sub-features:** FRG-001.
- **What it does:** A searchable library with filters and previews.
- **Rules and edge cases:**
  1. Search.
  2. Filters.
  3. Preview.
  4. Keyboard.
  5. Counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/library.ts` (new), tests `packages/core/tests/library.test.ts` (new)
- **Dependencies:** FRG-001
- **Acceptance:**
  - [ ] Filters work.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/fragments/library.ts`: search over title, text, description, tags and source with Arabic folding, filters by kind and by tag, previews cut at a word, counts per kind and per tag, the keyboard walk that stops at the ends instead of wrapping, and an empty state that distinguishes an empty library from a search that matched nothing. `[ ]` the pane itself, its focus order and the rendered tree are UI.
- **Arabic and RTL:** no direction-specific behavior. The 16 message keys this module returns are in `packages/core/src/i18n/catalogs/lanes/a18-fragments.ts` in both locales, and the two counting strings (the library count and the delete dialog) use the six Arabic plural categories rather than one form. Text round trips as stored, with no bidi marks added, and the caret is a UTF-16 offset, so an insert never splits a character.

### FRG-003 Insert a fragment into notes

- **Parent / sub-features:** FRG-001.
- **What it does:** Insert with source link and attribution line.
- **Rules and edge cases:**
  1. Link to source.
  2. Attribution option.
  3. Updates optional.
  4. Keyboard.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/insert.ts` (new), tests `packages/core/tests/insert.test.ts` (new)
- **Dependencies:** FRG-001
- **Acceptance:**
  - [ ] Source link inserted.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/fragments/insert.ts`: insert at a caret with the exact resulting text, the source id recorded on the note, an optional attribution line built from a localized key, `copy` and `linked` modes, a refresh that refuses to replace text the user has since edited, and a caret that never cuts a surrogate pair in half. `[ ]` the note editor's own insert path is UI.
- **Arabic and RTL:** no direction-specific behavior. The 16 message keys this module returns are in `packages/core/src/i18n/catalogs/lanes/a18-fragments.ts` in both locales, and the two counting strings (the library count and the delete dialog) use the six Arabic plural categories rather than one form. Text round trips as stored, with no bidi marks added, and the caret is a UTF-16 offset, so an insert never splits a character.

### FRG-004 Formula fragments

- **Parent / sub-features:** FRG-001.
- **What it does:** Formulas saved as text with a readable description.
- **Rules and edge cases:**
  1. Text form.
  2. Description.
  3. Copy.
  4. Render if supported.
  5. Arabic note.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/formula.ts` (new), tests `packages/core/tests/formula.test.ts` (new)
- **Dependencies:** FRG-001
- **Acceptance:**
  - [ ] Description stored.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/fragments/formula.ts`: the formula text with a required description and an optional note in the reader's language kept beside it, copy returning the formula alone, a spoken form that prefers the description, and a renderable check. `[ ]` rendering the notation is UI.
- **Arabic and RTL:** no direction-specific behavior. The 16 message keys this module returns are in `packages/core/src/i18n/catalogs/lanes/a18-fragments.ts` in both locales, and the two counting strings (the library count and the delete dialog) use the six Arabic plural categories rather than one form. Text round trips as stored, with no bidi marks added, and the caret is a UTF-16 offset, so an insert never splits a character.

### FRG-005 Diagram fragments

- **Parent / sub-features:** FRG-001.
- **What it does:** Ink diagrams saved with alt text and zoom.
- **Rules and edge cases:**
  1. Alt text.
  2. Zoom.
  3. Export.
  4. Edit copy.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/diagram.ts` (new), tests `packages/core/tests/diagram.test.ts` (new)
- **Dependencies:** ALT-004
- **Acceptance:**
  - [ ] Alt text present.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/fragments/diagram.ts`: ink strokes with required alt text, zoom clamped to 0.25 to 4, bounds in page units and an export record carrying the alt text, zoom and stroke count. `[ ]` the PNG or SVG export itself and the viewer are UI.
- **Arabic and RTL:** no direction-specific behavior. The 16 message keys this module returns are in `packages/core/src/i18n/catalogs/lanes/a18-fragments.ts` in both locales, and the two counting strings (the library count and the delete dialog) use the six Arabic plural categories rather than one form. Text round trips as stored, with no bidi marks added, and the caret is a UTF-16 offset, so an insert never splits a character.

### FRG-006 Fragment sync and export

- **Parent / sub-features:** FRG-001.
- **What it does:** Fragments sync and export as files.
- **Rules and edge cases:**
  1. Format.
  2. Media.
  3. Round trip.
  4. Conflicts.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/sync.ts` (new), tests `packages/core/tests/sync.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Round trip.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/fragments/sync.ts`: a versioned bundle that round trips and skips rows it cannot read, a stable natural key in the shape `computeRecordNaturalKey` uses, and a merge where a tombstone beats any edit and the earliest delete time is kept. `[ ]` there is no `fragments` table or migration yet, so nothing syncs until one lands; conflicts are reported per id but nothing asks the user to choose, because without a base snapshot there is nothing to show.
- **Arabic and RTL:** no direction-specific behavior. The 16 message keys this module returns are in `packages/core/src/i18n/catalogs/lanes/a18-fragments.ts` in both locales, and the two counting strings (the library count and the delete dialog) use the six Arabic plural categories rather than one form. Text round trips as stored, with no bidi marks added, and the caret is a UTF-16 offset, so an insert never splits a character.

### FRG-007 Fragment usage tracking

- **Parent / sub-features:** FRG-001.
- **What it does:** Show where a fragment is used, locally.
- **Rules and edge cases:**
  1. List.
  2. Jump.
  3. Delete warning.
  4. Count.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/usage.ts` (new), tests `packages/core/tests/usage.test.ts` (new)
- **Dependencies:** FRG-003
- **Acceptance:**
  - [ ] Warning on delete.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/fragments/usage.ts`: usage counted from the note's recorded fragment ids, a delete plan that asks first when the fragment is used and offers a 10 second undo when it is not, the notes listed as jump targets, a delete that writes a tombstone so it reaches other devices, and an undo that clears it. `[ ]` the dialog itself and the note links are UI; a note written before fragment ids were recorded cannot be counted.
- **Arabic and RTL:** no direction-specific behavior. The 16 message keys this module returns are in `packages/core/src/i18n/catalogs/lanes/a18-fragments.ts` in both locales, and the two counting strings (the library count and the delete dialog) use the six Arabic plural categories rather than one form. Text round trips as stored, with no bidi marks added, and the caret is a UTF-16 offset, so an insert never splits a character.

### FRG-008 Fragment tests

- **Parent / sub-features:** FRG-001.
- **What it does:** Named tests for saving a fragment, inserting it, deleting it with a warning, and syncing it.
- **Rules and edge cases:**
  1. Save: selecting 'ab cd' in a document at offset 10 to 15 saves a fragment with text 'ab cd', `docId`, `start: 10`, `end: 15`; an empty selection is rejected with `empty_selection`.
  2. Limit: a fragment of 5001 characters is rejected, 5000 is accepted (proposal limit).
  3. Insert: inserting a fragment into a note at caret 4 of 'abcdefgh' gives 'abcdXXXXefgh' for fragment text 'XXXX' and records `insertedFrom: fragmentId`.
  4. Delete warning: a fragment used in 3 notes shows 'Used in 3 notes' and requires confirm; a fragment used in 0 notes deletes at once with undo for 10 seconds.
  5. Deleting a fragment never changes the text already inserted in the notes.
  6. Sync: two devices delete and edit the same fragment; the delete wins as a tombstone, matching the tombstone rule in `packages/db/src/sync.ts` (read).
  7. Arabic: a fragment of 'مرحبا بالعالم' keeps its text and byte order unchanged after save, insert and sync.
- **Data:** Fixtures: 1 document of 100 characters, 3 notes using one fragment, 1 unused fragment.
- **API and events:** Functions under test: `saveFragment`, `insertFragment`, `deleteFragment`, `fragmentUsage`.
- **UI:** Render test: the delete dialog shows the usage count and focuses Cancel first.
- **Repo placement:** `packages/core/src/fragments/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** FRG-001
- **Acceptance:**
  - [ ] Saving offsets 10 to 15 stores start 10 and end 15.
  - [ ] An empty selection is rejected.
  - [ ] Insert at caret 4 yields the exact expected string.
  - [ ] A fragment used in 3 notes asks for confirmation; an unused one does not.
  - [ ] Inserted text survives fragment deletion.
- **Test plan:** Vitest `packages/core/tests/fragments.test.ts`: `save_offsets_10_15`, `empty_selection_rejected`, `limit_5000_ok_5001_rejected`, `insert_at_caret_4`, `delete_used_in_3_confirms`, `delete_unused_undo_10s`, `delete_keeps_inserted_text`, `delete_wins_over_edit_on_sync`, `arabic_text_roundtrip`. All nine exist and pass. Beside them: `a fragment needs a source, and an image does not`, `tags are folded, trimmed, deduplicated and capped`, `a title defaults to the first line of the excerpt`, `search folds Arabic and filters by kind and tag`, `the empty state says which kind of empty it is`, `previews collapse whitespace and cut at a word`, `keyboard walk stops at the ends`, `counts every kind, and the filter row lists them all`, `attribution names the title and the source`, `a linked insert refreshes only when the old text is still there`, `a caret never cuts a character in half`, `a caret that is not a number is refused`, `undoing a save drops the fragment`, `a formula needs words as well as notation`, `a diagram needs alt text and at least one stroke`, `a bundle round trips and skips rows it cannot read`, `the later edit wins and is reported as a conflict`, `a record key is stable under Arabic folding`, and `every fragment message key resolves in English and Arabic`.
- **Sources:** our design
- **Baseline:** `[x]` the nine named cases below, all in `packages/core/tests/fragments.test.ts` (27 cases with the surrounding rules). The per entry test file names in the repo placements above (`save.test.ts`, `library.test.ts`, `insert.test.ts`, `formula.test.ts`, `diagram.test.ts`, `sync.test.ts`, `usage.test.ts`, `tests.test.ts`) collide with existing files in `packages/core/tests`, so every case lives in the one file this entry's test plan names. The tombstone behaviour they rely on is still the one in `packages/db/src/sync.ts`, and the merge here follows it.
- **Arabic and RTL:** no direction-specific behavior. The 16 message keys this module returns are in `packages/core/src/i18n/catalogs/lanes/a18-fragments.ts` in both locales, and the two counting strings (the library count and the delete dialog) use the six Arabic plural categories rather than one form. Text round trips as stored, with no bidi marks added, and the caret is a UTF-16 offset, so an insert never splits a character.
