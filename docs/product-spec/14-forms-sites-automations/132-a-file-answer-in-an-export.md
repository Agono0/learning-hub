# 14.132 A file answer in an export

Header: repo read at branch head `37f41a57` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what a respondent's uploaded file becomes when responses leave the building: a spreadsheet cell cannot hold a file, and an export that forgets them quietly loses a quarter of some forms. The CSV export is FRS-007's family; the spreadsheet shape is `90-exporting-responses-as-a-spreadsheet.md` (XLS-001's family); the upload field itself is `02-form-builder-and-fields.md` (FFM-006); download links are IDO-001's family; the respondent-data stance is `110-what-a-response-records-about-its-respondent.md` (RRM-001).

### XFA-001 The cell names the file, and a companion archive carries the bytes

- **Parent / sub-features:** FRS-007's family. Children XFA-001.1 (the cell), XFA-001.2 (the companion archive).
- **What it does:** In a CSV or spreadsheet export, a file answer appears as the file's original name exactly as the respondent named it; when the form has any file field, the export offers a companion archive that carries the files themselves with a small manifest mapping each file to its response row.
- **Rules and edge cases:**
  - 1. The cell holds the original filename, UTF-8 as authored, never a stored-path or an id, because the export is for people first (XLS-001's rule 1).
  - 2. A multi-file answer lists its names in one cell in the field's own order, separated by a stated delimiter, matching XLS-002's multi-value rule.
  - 3. The companion archive names each file by its response's code where SRL applies and its field's key, with a collision suffix stated, because two respondents both calling a file "cv.pdf" is the normal case, not the edge.
  - 4. The manifest inside the archive is one row per file: response code, field key, original name, stored name and size, so the mapping never depends on parsing filenames.
  - 5. A response whose file was already removed by retention (RAR-001's family, 111's family) exports the filename with a stated marker, because pretending the file is there is worse than saying it is gone.
- **Data:** none new; reads the upload field's stored references (FFM-006).
- **API and events:** rides the existing export job path (XLS-003); no new events.
- **UI:** the export dialog's one extra choice, "include uploaded files", shown only when the form has a file field.
- **Repo placement:** the export job next to XLS-003's streaming path (`new` branch), tests (`new`).
- **Dependencies:** FRS-007; XLS-001, XLS-002, XLS-003; FFM-006; RAR-001's family.
- **Acceptance:**
  - [ ] A file answer exports as its original name in the cell.
  - [ ] The companion archive's manifest resolves every file to its response row.
  - [ ] A removed file exports as the name with the marker.
- **Test plan:** a two-same-name-files test; a manifest round-trip test; a removed-file test; an Arabic filename test.
- **Sources:** our design; FFM-006's stored reference and XLS-001's people-first rule read in the tree.
- **Baseline:** `[ ]` no file-aware export exists; the export job and the upload field it reads are `[x]` in the tree.
- **Arabic and RTL:** Filenames keep their own direction and encoding exactly as authored; the manifest is UTF-8 with ASCII field names, per XAR-001's manifest rule.

### XFA-002 An export never carries a download link in place of a file

- **Parent / sub-features:** XFA-001. Children: none.
- **What it does:** Neither the cell nor the manifest substitutes a link for the file itself, because download links expire (IDO-001's window) and an export is taken precisely to outlive the platform's conveniences.
- **Rules and edge cases:**
  - 1. No URL to a file appears in an export, stated next to the export dialog's file choice, so the owner learns the rule where they would hit it.
  - 2. An owner who wants files one at a time uses the inbox's own download per response (FRS-002's family), which is the interactive path with the link window; the export is the durable path, and the two never mix shapes.
  - 3. A plan's storage limit refusing the companion archive (ENT-001's family) refuses the whole export with the reason, never silently dropping to filenames only.
- **Data:** none.
- **API and events:** none.
- **UI:** the stated line at the export dialog.
- **Repo placement:** the export job's copy and validation (`new`).
- **Dependencies:** IDO-001's family; ENT-001's family; FRS-002's family.
- **Acceptance:**
  - [ ] No export artifact contains a file URL.
  - [ ] A storage refusal names the limit and aborts the export.
- **Test plan:** an export-content scan test; a limit-refusal test.
- **Sources:** our design; IDO-001's expiry window and ENT-001's refusal discipline read in the tree.
- **Baseline:** `[x]` by construction today - no export carries links; this entry keeps it that way.
- **Arabic and RTL:** The stated line is translated like every other export string.
