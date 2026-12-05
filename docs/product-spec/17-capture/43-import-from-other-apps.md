# 17.43 Import from other apps

**Status:** reachable - `apps/web/src/server/handlers/calendar/import/route.ts` exists and the import graph reaches it; `packages/core/tests/anki-io.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover importing notes and bookmarks from open or exported formats, never from quarantined products. Core capture is 17.1 to 17.16.

### SPT-001 Import from plain files

- **Parent / sub-features:** SPT-000 import. Children SPT-002 to SPT-008.
- **What it does:** Import markdown, text and html files as captures with folders as tags.
- **Rules and edge cases:**
  1. Folder path to tags.
  2. Front matter read as metadata.
  3. Dry run first.
  4. Report of created and skipped.
  5. Original files untouched.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/files.ts` (new), tests `packages/core/tests/files.test.ts` (new)
- **Dependencies:** CHR-001
- **Acceptance:**
  - [ ] Dry run lists counts.
  - [ ] Originals unchanged.
- **Test plan:** Fixture import of 50 files.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-002 Import browser bookmarks

- **Parent / sub-features:** SPT-001.
- **What it does:** Bookmark exports in the standard html format become link captures.
- **Rules and edge cases:**
  1. Folders to tags.
  2. Dupes skipped by canonical URL.
  3. Dates kept.
  4. Progress shown.
  5. Fetch of pages is optional.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/bookmarks.ts` (new), tests `packages/core/tests/bookmarks.test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] Dupes skipped.
  - [ ] Dates kept.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-003 Import from CSV

- **Parent / sub-features:** SPT-001.
- **What it does:** CSV with a column mapping creates captures or tasks.
- **Rules and edge cases:**
  1. Mapping screen.
  2. Preview of 20 rows.
  3. Encoding detect.
  4. Errors listed with row numbers.
  5. Arabic UTF 8 tested.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/csv.ts` (new), tests `packages/core/tests/csv.test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] Preview works.
  - [ ] Errors have row numbers.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-004 Import calendar files

- **Parent / sub-features:** SPT-001.
- **What it does:** Standard calendar files create dated items.
- **Rules and edge cases:**
  1. Events to deadlines option.
  2. Time zones kept.
  3. Recurrence kept as rule.
  4. Unsupported fields listed.
  5. No account link.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/ics.ts` (exists, parser and writer), tests `packages/core/tests/ics-parse.test.ts` (exists); mapping to captures is new (see ICL-003)
- **Dependencies:** TZN-001
- **Acceptance:**
  - [ ] Zone preserved.
  - [ ] Unsupported listed.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[~]` a calendar parser with 16 tests and a bounded feed fetch exist (`packages/core/src/ics.ts`, `apps/web/src/server/handlers/calendar/import/route.ts`, verified); it ignores TZID and does not expand RRULE (see ICL-001); file import and the capture mapping are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-005 Import large archives safely

- **Parent / sub-features:** SPT-001.
- **What it does:** Large archives are read through a bounded ZIP reader with fixed limits. The earlier proposal of 2 GB and 20000 files is replaced by the limits already in code.
- **Rules and edge cases:**
  1. Verified `APKG_LIMITS`: input 100 MiB, one entry 64 MiB, 100000 entries, total 128 MiB. Verified `EPUB_LIMITS`: input 100 MiB, one entry 16 MiB, 50000 entries, total 128 MiB. These replace the proposal of 2 GB and 20000 files, which would allow memory use far above what the reader is built for.
  2. Verified: the reader parses the central directory itself, checks every header (overlaps included) before inflating anything, inflates only the entries a caller asks for, in pushes of at most 4096 input bytes, and requires actual size equal to declared size and a matching CRC-32. Nothing is cut silently.
  3. Verified fail closed list: ZIP64, encrypted entries, methods other than stored and deflate, duplicate names (also case only), a local header that disagrees with the central one, trailing bytes, truncated or non ZIP input, and an `.apkg` holding both `collection.anki2` and `collection.anki21`. Path traversal is not a risk because entries are read by name into memory and nothing is written to disk by path (no temp folder exists).
  4. Verified: the maximum expansion ratio is 1032 to 1 (`MAX_DEFLATE_RATIO`); an overrun is caught within about 4.6 MB of output past the declared size; a header that lies small or large is refused.
  5. Verified collection budgets (`APKG_SQLITE_BUDGETS`): 8 Mi characters for models and decks JSON each, 10000 models, 100000 decks, 200000 notes, page size 1000, 1 Mi characters per note fields, 64 Ki characters of tags, 64 Mi characters over all notes, 1000000 card rows. Limits count UTF-16 units, not UTF-8 bytes.
  6. Verified memory note in the file: a whole APKG import can reach about 450 to 500 MiB (derived, not measured), so the phone import must say so before starting for files over 50 MiB (proposal).
  7. Rule: nested archives are never opened: an `.apkg` media entry that is itself a ZIP is not read (media is not inflated at all today).
  8. Rule: progress and cancel apply to the note paging step (1000 notes per page); cancel closes the database and keeps nothing (verified: the database is closed when a budget refuses).
  9. Rule: every refusal shows its named error text and no partial deck.
- **Data:** No stored data; the limits are constants `APKG_LIMITS`, `EPUB_LIMITS`, `APKG_SQLITE_BUDGETS`.
- **API and events:** `openBoundedZip(bytes, limits)`, `parseApkg` (exist); errors `ArchiveLimitError` and `ApkgBudgetError` (exist); event `import.refused {code}` with no names.
- **UI:** Before import: size line and a warning over 50 MiB; during: 'Reading notes 3000 of 12000' with Cancel; after a refusal: the error sentence and what limit was hit.
- **Repo placement:** `APKG_LIMITS`, `EPUB_LIMITS`, `MAX_DEFLATE_RATIO` and `openBoundedZip` in `packages/core/src/archive-limits.ts`, used from `packages/core/src/ingest.ts`. Not built: the size warning, the progress and cancel UI, and the refusal event.
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] A 100 MiB plus 1 byte archive is refused before any inflate.
  - [ ] An entry that expands past 64 MiB is refused and never fully inflated.
  - [ ] Both collection files present is refused.
  - [ ] A note with 1 Mi plus 1 characters is refused by name.
  - [ ] Cancel during paging leaves no deck.
  - [ ] The 50 MiB warning shows before work starts.
- **Test plan:** Tests: existing in `archive-containment.test.ts` (26, read) such as 'refuses over-limit input and entry count at open', 'refuses a real deflate bomb at the entry limit and never inflates it', 'aborts when the header lies small about a bomb', 'refuses ZIP64 markers, unsupported methods and encrypted entries', 'refuses duplicate names, including case-only duplicates', 'refuses when both collection.anki2 and collection.anki21 are present'; in `apkg-sqlite-budgets.test.ts` (23) such as 'refuses a note whose fields exceed the per-note budget', 'accepts a note exactly at the per-note budget', 'refuses a model-count explosion', 'closes the database when a budget refuses', 'refuses astral chars that exceed the limit counted in UTF-16 units'. New: `warning_over_50_mib_shown`, `cancel_mid_paging_no_deck`, `refusal_event_no_names`, `nested_zip_media_never_read`.
- **Sources:** `packages/core/src/archive-limits.ts`, `packages/core/src/anki.ts` (`APKG_SQLITE_BUDGETS`), `packages/core/tests/archive-containment.test.ts` and `packages/core/tests/apkg-sqlite-budgets.test.ts` (read).
- **Baseline:** `[x]` the bounded reader, the 3 limit sets and 49 tests exist (verified); the size warning, progress and cancel UI and the refusal event are `[ ]`. No temp folder is used, so 'temp cleared after' does not apply.
- **Arabic and RTL:** Error sentences exist in Arabic; file names stay left to right.

### SPT-006 Import undo

- **Parent / sub-features:** SPT-001.
- **What it does:** A whole import can be undone within 7 days.
- **Rules and edge cases:**
  1. Batch id on each item.
  2. Undo removes unedited items only.
  3. Edited items kept and listed.
  4. Confirm with counts.
  5. Log kept.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/undo.ts` (new), tests `packages/core/tests/undo.test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] Edited items kept.
  - [ ] Counts match.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPT-007 Import mapping presets

- **Parent / sub-features:** SPT-001.
- **What it does:** Reusable mappings. The real import already has a mapping layer for note types that lack a template, so presets build on it.
- **Rules and edge cases:**
  1. Verified in `anki-import/map.ts`: `mapUnmatchedModel` turns notes of an unknown note type into cards, with `MAP_LIMITS` including `maxOutputChars` of 64 Mi (64 * 1024 * 1024) and a refusal 'rendered cards over the output budget' when exceeded.
  2. Rule: a preset saves a note type name, the field to use as front, the field to use as back, and the tags rule; it has `{name (1 to 60), version 1, noteType, front, back, tagsMode}`.
  3. Rule: presets are device local; at most 20; the 21st asks to delete one; names are unique after trim and case fold.
  4. Rule: Edit and Delete exist per preset; Export writes a JSON file with `version` 1 and a checksum field; Import of a preset file with an unknown version is refused with 'This preset is from a newer version'.
  5. Rule: an applied preset whose note type or fields do not exist in the file is skipped and the screen shows the plain mapping step instead of failing.
  6. Rule: a preset never contains deck content or card text.
  7. Rule: the preset list loads under 50 ms for 20 presets (proposal).
- **Data:** localStorage `lh-import-presets` (proposed key): `{version: 1, presets: [{name, noteType, front, back, tagsMode}]}` max 20.
- **API and events:** Pure `applyPreset(model, preset): Mapping|null` (new) over the existing `mapUnmatchedModel`; events `import.preset {action}`.
- **UI:** Mapping step: preset menu, 'Save as preset', Edit, Delete, Export; text states 'Preset not used: field Back is missing'.
- **Repo placement:** `packages/core/src/import/presets.ts` (new), tests `packages/core/tests/presets.test.ts` (new)
- **Dependencies:** SPT-003
- **Acceptance:**
  - [ ] Saving a preset named 'Vocab' then importing a file with the same note type preselects its fields.
  - [ ] A 21st preset is refused with the delete prompt.
  - [ ] A preset for a missing field is skipped with a message.
  - [ ] A version 2 preset file is refused.
  - [ ] The file contains no card text.
- **Test plan:** Tests (new): `save_and_apply_same_notetype`, `missing_field_skipped_with_message`, `unknown_notetype_skipped`, `twenty_first_refused`, `name_unique_case_fold` (input 'Vocab' then 'vocab' refused), `export_has_version_and_checksum`, `import_version_2_refused`, `preset_has_no_card_text`, `output_budget_64mi_still_enforced`.
- **Sources:** `packages/core/src/anki-import/map.ts` (read) and our design.
- **Baseline:** `[~]` the unmatched note type mapping with its output budget exists (verified); presets, storage, export and UI are `[ ]`.
- **Arabic and RTL:** Preset names accept Arabic; field names keep their own direction.

### SPT-008 Import quarantine rule

- **Parent / sub-features:** SPT-001.
- **What it does:** Spec states that importers for quarantined products are not built here.
- **Rules and edge cases:**
  1. List from QUARANTINE.md.
  2. Generic formats only.
  3. Doc says so in help.
  4. Review item in each release.
  5. Users may use generic exports.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/import/quarantine.ts` (new), tests `packages/core/tests/quarantine.test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] No importer for listed products.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
