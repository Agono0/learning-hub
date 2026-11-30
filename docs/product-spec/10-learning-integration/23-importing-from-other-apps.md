# 10.23 Importing from other apps

Header: repo read at branch head `e35a99f6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns imports that are not Anki: a generic file import, the source profiles for the apps people commonly leave, and the report and undo that any import needs. The Anki path with its own rules is `13-anki-import.md` (IMP-001 to IMP-012); the card validator is `05-card-formats-and-authoring.md` (CRD-001); the workspace import and migration of a whole workspace is `../15-plans-admin-export/06-import-and-migration.md`.

Read in the tree before writing:

- `13-anki-import.md` already defines the shared pipeline: a parsed input, a validated card, a report and a batch identity. This file reuses that pipeline rather than defining a second one, and states only what differs for non-Anki sources.
- `packages/db/src/schema.ts`: `cards.sourceKey` is unique with `cards_source_key_idx`, and there is no note or note-type table. An importer therefore has to derive a stable `sourceKey` from the source, or the same file imported twice creates duplicates.
- `packages/core/src/curriculum/authoring/sanitize.ts` is the only sanctioned path for turning imported HTML into safe content, and it carries its own meta allow-list and no-referrer rule.
- Nothing in the tree parses any third-party export format other than Anki's.

### OIM-001 One import pipeline, one profile per source app

- **Parent / sub-features:** root of 10.23. Children OIM-002 (generic files), OIM-003 (report and undo).
- **What it does:** Every non-Anki import goes through the same stages (read, parse, validate, preview, write, report), and each source app is a profile that supplies only its parsing and its field mapping.
- **Rules and edge cases:**
  - 1. The stages are fixed and shared: nothing about a source app may skip validation or the preview.
  - 2. A profile declares the source name, the file kinds it accepts, the fields it can map and the known defects it tolerates, and the profile list is closed and stated.
  - 3. The first release carries four profiles: a generic delimited file, a Markdown-with-headings file, a JSON card array, and a plain question-and-answer text file. Any other app is imported through one of those four rather than through a bespoke parser.
  - 4. A `sourceKey` is derived from the source's own stable identifier when it has one, and from a stated content hash when it does not, so importing the same file twice updates rather than duplicates.
  - 5. Every imported string passes `sanitize.ts`; a profile that would carry HTML carries it through that path, and raw HTML from a file never reaches a card.
  - 6. An import never fabricates review history (the rule STC-001 already states for Anki), so every imported card is new and its schedule starts from the deck's own settings.
  - 7. A profile that meets an encoding it cannot read reports the encoding and stops, rather than importing replacement characters into a learner's cards.
  - 8. A test imports the same file twice and asserts no duplicate card appears.
  - 9. A test imports a file containing HTML and asserts the card content is the sanitized output.
  - 10. A test asserts no imported card carries a `revlog` row.
- **Data:** the import batch record from the Anki path (`new` there); no new table here.
- **API and events:** `POST /api/import/:profile/preview` and `/commit` (`new`). Events `import.previewed`, `import.committed`.
- **UI:** an import screen with a profile picker and a file drop.
- **Repo placement:** core `packages/core/src/import/profiles.ts` (`new`), tests (`new`).
- **Dependencies:** IMP-001, CRD-001, STC-001, DKC-004.
- **Acceptance:**
  - [ ] All imports share the same stages.
  - [ ] The profile list is closed and stated.
  - [ ] `sourceKey` is stable, so a re-import updates.
  - [ ] Imported content is always sanitized.
  - [ ] No import writes review history.
- **Test plan:** a re-import deduplication test; a sanitize test; a no-revlog test; an encoding-refusal test.
- **Sources:** our design; the pipeline and the no-fabrication rule are `13-anki-import.md`'s.
- **Baseline:** `[ ]` no non-Anki importer exists.
- **Arabic and RTL:** Imported text keeps its own direction; the screen and the profile names are translated.

### OIM-002 A generic file import maps columns and writes nothing until confirmed

- **Parent / sub-features:** OIM-001. Children OIM-002.1 (mapping), OIM-002.2 (dry run).
- **What it does:** A learner drops a delimited file, maps its columns to a card's fields, sees a dry run of the first stated number of rows as they would be written, and only then commits.
- **Rules and edge cases:**
  - 1. The mapping screen detects the delimiter and the header row, shows them, and lets the learner correct both.
  - 2. Each column maps to one target field or is ignored, and the mapping must cover the fields the chosen card format requires, or the commit is refused with the missing field named.
  - 3. The dry run shows the parsed card, the derived `sourceKey` and any validation failure for the first stated number of rows, and the number is stated on the screen.
  - 4. A row that fails validation is not silently dropped: the commit refuses while any row fails, unless the learner chooses to skip failing rows, and the choice is recorded on the batch.
  - 5. A quoted field containing the delimiter or a newline parses correctly, and a malformed row reports its line number.
  - 6. A file over the stated row or size limit is refused with the limit named before parsing, so a large file fails fast.
  - 7. The preview writes nothing: the commit is the only stage that touches the database, which a test asserts by comparing row counts before and after a preview.
  - 8. A test imports a file with quoted delimiters and newlines and asserts the parsed values.
  - 9. A test asserts a preview changes no table.
  - 10. A test asserts a missing required field refuses the commit with the field named.
- **Data:** the import batch record (`new`).
- **API and events:** the generic profile's preview and commit (`new`).
- **UI:** the mapping and dry-run screens.
- **Repo placement:** core `packages/core/src/import/delimited.ts` (`new`), tests (`new`).
- **Dependencies:** OIM-001, CRD-001.
- **Acceptance:**
  - [ ] Delimiter and header are detected and correctable.
  - [ ] A missing required field refuses the commit with the field named.
  - [ ] The dry run shows parsed card, `sourceKey` and failures for a stated number of rows.
  - [ ] A failing row stops the commit unless skipping is chosen and recorded.
  - [ ] A preview writes nothing.
- **Test plan:** a quoted-field parse test; a preview-no-write test; a missing-field test; a limit-refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no delimited importer exists.
- **Arabic and RTL:** Delimited files are read as UTF-8 with a stated fallback; the mapping table mirrors.

### OIM-003 The report says what was skipped, and an import can be undone as a unit

- **Parent / sub-features:** OIM-001. Children OIM-003.1 (report), OIM-003.2 (undo).
- **What it does:** Every import ends with a report naming what was created, updated and skipped with reasons, and the whole import can be removed in one action inside a stated window.
- **Rules and edge cases:**
  - 1. The report counts created, updated, skipped and failed, and lists the first stated number of skipped and failed rows with their line numbers and reasons.
  - 2. The report is kept with the batch and can be downloaded, so a learner who imported last month can still see what happened.
  - 3. Undo removes exactly the cards the batch created and reverts the cards it updated to their previous content, using the batch id rather than a timestamp.
  - 4. Undo refuses to remove a card that has reviews recorded after the import, and lists those cards instead, because deleting reviewed cards would destroy history a learner actually made (the rule `revlog` already implies).
  - 5. The undo window is stated and is the same kind of window the batch conversion uses (CFM-002), so the two behave alike.
  - 6. Undo of an import that only updated cards restores content and leaves schedules alone, since the schedule belongs to the reviews.
  - 7. A test imports, reviews one card, undoes, and asserts the reviewed card is listed rather than removed.
  - 8. A test undoes an import of new cards and asserts every created card is gone and no other card changed.
  - 9. A test asserts the report counts match the rows in the file.
- **Data:** the import batch record with `state` and `window_ends_at` (`new`).
- **API and events:** `GET /api/import/:batch/report` and `POST /api/import/:batch/undo` (`new`). Events `import.reported`, `import.undone`.
- **UI:** the report screen and the undo action.
- **Repo placement:** core `packages/core/src/import/report.ts` (`new`), tests (`new`).
- **Dependencies:** OIM-001, CFM-002, SES-003.
- **Acceptance:**
  - [ ] The report counts created, updated, skipped and failed with reasons.
  - [ ] The report is downloadable after the fact.
  - [ ] Undo works by batch id, not by timestamp.
  - [ ] Undo refuses to remove a card reviewed after the import and lists it.
  - [ ] Undo of an update-only import leaves schedules alone.
- **Test plan:** a report-count test; a reviewed-card-refusal test; an undo-exactness test; a window-expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no import report or undo exists.
- **Arabic and RTL:** The report is translated and mirrors; file names and line numbers stay Latin.
