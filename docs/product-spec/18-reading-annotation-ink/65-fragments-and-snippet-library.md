# 18.65 Fragments library

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/fragments/diagram.ts` exists and the import graph reaches it; `packages/core/tests/sync.test.ts` imports it; not driven in a browser.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/fragments/save.ts`, `packages/core/src/fragments/types.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/fragments/library.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/fragments/insert.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/fragments/formula.ts`, `packages/core/src/fragments/types.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/fragments/diagram.ts`, `packages/core/src/fragments/types.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/fragments/sync.ts`, `packages/core/src/fragments/types.ts`, `packages/core/src/fragments/usage.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/fragments/types.ts`, `packages/core/src/fragments/usage.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Test plan:** Vitest `packages/core/tests/fragments.test.ts`: `save_offsets_10_15`, `empty_selection_rejected`, `limit_5000_ok_5001_rejected`, `insert_at_caret_4`, `delete_used_in_3_confirms`, `delete_unused_undo_10s`, `delete_keeps_inserted_text`, `delete_wins_over_edit_on_sync`, `arabic_text_roundtrip`.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/fragments/insert.ts`, `packages/core/src/fragments/save.ts`, `packages/core/src/fragments/sync.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: fragment functions do not exist; the tombstone behavior they rely on is in `packages/db/src/sync.ts` (read).
- **Arabic and RTL:** no direction-specific behavior.
