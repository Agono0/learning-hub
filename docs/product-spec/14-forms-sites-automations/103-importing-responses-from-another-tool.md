# 14.103 Importing responses from another tool

Header: repo read at branch head `1b82301b` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns bringing historical responses into a form's inbox from a spreadsheet another tool exported: the mapping, the honesty marks, and the codes. The unique codes are `24-a-unique-code-on-every-response.md`, whose rule 5 already assumes this import; the notes-side importer is `06-import-and-migration.md` in 15 and does not cover responses.

Read in the tree before writing:

- `02-form-builder-and-fields.md` (FFM-002) for the field model the mapping targets

### RIM-001 A CSV of past responses imports into a form with a field mapping and an honest imported mark

- **Parent / sub-features:** FRS-002. Children RIM-001.1 (mapping), RIM-001.2 (marks).
- **What it does:** The owner uploads a spreadsheet from the old tool, maps its columns to the form's fields, and the rows land in the inbox as responses marked as imported with their original submit date.
- **Rules and edge cases:**
  - 1. Mapping is by the owner: each CSV column goes to one field or is skipped, and the preview shows the first rows mapped before anything is written, per the importer discipline of 15's 06.
  - 2. A row that fails a field's validation (FFM-003) is skipped and listed in the import report with its row number and reason; the import completes with the good rows, because a historical import blocked by one bad cell is a migration killer.
  - 3. Imported responses carry their original submit timestamp from a mapped date column when one exists, and are marked imported either way, because a chart that mixes them with native traffic silently is a lie (09's analytics family).
  - 4. Imported rows count toward the form's response total but never trigger notifications, automations or webhooks (FRS-003, AUE-001), because replaying history as events is how a migration spam-fires a hundred rules.
  - 5. Codes are assigned on import from the top of the sequence (24's rule 5), and the import report states the range.
  - 6. A closing count (FRS-008.3) does not count imported rows against the cap unless the owner chooses that, with the default stated; a historical archive must not close a live form.
  - 7. File-upload answers cannot import, because the bytes live in the old tool; the column maps to nothing and the report says so plainly per affected row.
  - 8. The import is one transaction per batch with a report of written, skipped and why, and re-running the same file is detected by content hash and refused, because a double import is a doubled history.
  - 9. Importing into a form the member cannot edit is refused; the act is an owner-level write.
  - 10. Imported rows join exports (FRS-007, XLS-001) and search (36's family) like native rows, carrying their imported mark.
- **Data:** the response rows gain `imported boolean` and the import batch id (`new` column, migration placeholder 089).
- **API and events:** an import route with upload, mapping and commit phases (`new`); an `form.responses_imported` event with the counts, and no per-row events.
- **UI:** the import wizard under the inbox's menu; the report screen; the imported mark on inbox rows.
- **Repo placement:** the import pipeline next to the CSV export path (`new` module); the wizard in the inbox screens.
- **Dependencies:** FRS-001, FRS-002, FFM-003; 24's code rules; FRS-008.3; AUE-001 for the no-automation rule.
- **Acceptance:**
  - [ ] Mapping preview precedes writes; bad rows skip with reasons.
  - [ ] Imported rows fire no notifications, automations or webhooks.
  - [ ] Re-import of the same file is refused by hash.
- **Test plan:** a mapping-preview test; a partial-failure report test; a no-events test; a hash-refusal test.
- **Sources:** our design; the notes importer's discipline (15's 06) is the model.
- **Baseline:** [ ] verify the response row's storage shape before adding the imported mark.
- **Arabic and RTL:** the wizard and report are localized; column names from the old file render as they are, in their own script.

### RIM-002 The imported mark is permanent and honest

- **Parent / sub-features:** RIM-001.
- **What it does:** The imported mark never comes off, and any surface that could misread history labels imported data.
- **Rules and edge cases:**
  - 1. The mark survives edits through the correction flow (16's family), because editing an imported row does not make it native.
  - 2. Analytics date filters count imported rows under their original dates with an imported-breakdown toggle, so a migration does not fake a launch spike.
  - 3. A form duplicated from one with imported rows (FFM-008) starts empty; the mark never clones, because responses never copy.
- **Data:** none new.
- **API and events:** none.
- **UI:** the analytics toggle and the inbox mark.
- **Repo placement:** the toggle in the analytics surface (`new`).
- **Dependencies:** RIM-001; the families of 09 and 16; FFM-008.
- **Acceptance:**
  - [ ] The mark is permanent and labeled in analytics.
  - [ ] Copies never inherit responses.
- **Test plan:** a mark-persistence test; a toggle test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the imported label is a localized word.
