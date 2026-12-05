# 18.11 PDF forms and fillable fields

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. No form filling exists today. These entries cover reading and filling a PDF with AcroForm fields and the safe handling of a filled copy. Research: none specific; field behavior follows the PDF specification, and any platform limit not read in a primary source is marked `[unverified]`.

### PFR-001 Detect fields and show them in the reader

- **Parent / sub-features:** PFR-000 forms. Children PFR-002 fill, PFR-003 flatten.
- **What it does:** A PDF with form fields opens with a banner that says how many fields it has, and each field is reachable by tab and by tap.
- **Rules and edge cases:**
  1. Field types supported: text, checkbox, radio group, choice list, date.
  2. An unsupported field type (signature, barcode) is shown read only with a label saying why.
  3. The banner names the counts per type.
  4. Fields are highlighted with a light overlay that can be toggled.
  5. A PDF with no fields shows no banner.
- **Data:** `pdf_fields(document_id, page, name, type, rect, required, options_json)` in migration `040` (placeholder).
- **API and events:** `GET /api/documents/:id/fields`; event `pdf.fields.detected`.
- **UI:** banner, field overlay, and a field list panel.
- **Repo placement:** `packages/core/src/pdf/forms.ts` (new), `apps/web/src/components/PdfFormLayer.tsx` (new), tests `packages/core/tests/pdf-form-detect.test.ts` (new).
- **Dependencies:** PDF-001, PDF-002.
- **Acceptance:**
  - [ ] Five field types are detected.
  - [ ] An unsupported type is read only with a reason.
  - [ ] The banner states counts per type.
  - [ ] The overlay can be toggled.
- **Test plan:** fixture forms for each type, e2e open, manual.
- **Sources:** our design; no third party form library is a dependency.
- **Baseline:** `[ ]` no form support exists.
- **Arabic and RTL:** an Arabic form's field labels render with their direction and the field order follows the form, not the interface.

### PFR-002 Filling fields and keeping values local

- **Parent / sub-features:** PFR-001.
- **What it does:** A user fills fields and the values are stored as our own form data next to the document, not written into the original file.
- **Rules and edge cases:**
  1. Values are saved per document and per user, with a draft state until the user saves.
  2. The original file is never modified in place.
  3. A value that fails the field format (a date, a number) is marked with a message and not saved.
  4. Auto-advance to the next field is a setting, off by default.
  5. A form with 200 fields still scrolls smoothly (proposal).
- **Data:** `pdf_form_values(document_id, field_name, value_json, updated_at)`.
- **API and events:** `PUT /api/documents/:id/fields/values`.
- **UI:** field editor inline on the page and a form list panel.
- **Repo placement:** `packages/core/src/pdf/form-values.ts` (new), tests `packages/core/tests/pdf-form-values.test.ts` (new).
- **Dependencies:** PFR-001.
- **Acceptance:**
  - [ ] Values are stored separately from the file.
  - [ ] An invalid value is marked and not saved.
  - [ ] Auto-advance is off by default.
  - [ ] A 200 field form scrolls smoothly.
- **Test plan:** e2e fill and reopen, unit on validation, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no filling exists.
- **Arabic and RTL:** a text field follows content direction and a date field uses the calendar choice from ARS-008.

### PFR-003 Export a filled copy and flatten

- **Parent / sub-features:** PFR-001, PDF-007.
- **What it does:** The user exports a copy with values filled, either as editable fields or flattened so the values cannot be changed.
- **Rules and edge cases:**
  1. The export dialog offers two options with a one line explanation each.
  2. A flattened copy keeps appearance streams so it prints identically.
  3. The exported file name includes "filled" and the date.
  4. The original stays untouched and is still listed.
  5. An export with required fields empty warns and names them.
- **Data:** none.
- **API and events:** `POST /api/documents/:id/fields/export`.
- **UI:** export dialog with two options and a warning list.
- **Repo placement:** `packages/core/src/pdf/form-export.ts` (new), tests `packages/core/tests/pdf-form-export.test.ts` (new).
- **Dependencies:** PFR-002, PDF-007.
- **Acceptance:**
  - [ ] Both options are explained in one line each.
  - [ ] A flattened copy prints identically in the fixture.
  - [ ] Empty required fields are named.
  - [ ] The original is untouched.
- **Test plan:** export and print comparison, manual, file inspection.
- **Sources:** our design.
- **Baseline:** `[ ]` no form export exists.
- **Arabic and RTL:** the exported copy keeps Arabic field values with correct shaping.

### PFR-004 Signatures: what we do and do not do

- **Parent / sub-features:** PFR-000.
- **What it does:** The app supports an image or a drawn signature placed in a signature field as a visual mark, and states plainly that this is not a cryptographic digital signature.
- **Rules and edge cases:**
  1. The placement flow shows the field rectangle and asks for confirmation.
  2. The saved signature image is stored encrypted and reused only on this device unless the user allows sync.
  3. The UI says "visual signature, not a certified digital signature" at the point of use.
  4. A document that requires a certificate signature is refused with a message naming that limit.
  5. A signed copy is exported as a new file, never over the original.
- **Data:** signature image reference per user and device.
- **API and events:** `POST /api/documents/:id/fields/sign`.
- **UI:** placement sheet with the field outline and a confirmation.
- **Repo placement:** `packages/core/src/pdf/signature.ts` (new), tests `packages/core/tests/pdf-signature.test.ts` (new).
- **Dependencies:** PFR-002, area 27.
- **Acceptance:**
  - [ ] Placement requires confirmation.
  - [ ] The limit is stated at the point of use.
  - [ ] A certificate requirement is refused with a message.
  - [ ] A signed copy is a new file.
- **Test plan:** e2e placement, manual on a real form, review of the wording.
- **Sources:** our design; the distinction between a visual mark and a certificate signature is stated in the UI, not assumed by the user.
- **Baseline:** `[ ]` no signature support exists.
- **Arabic and RTL:** the placement sheet mirrors and the signature image is direction free.

### PFR-005 Form field validation and required fields

- **Parent / sub-features:** PFR-002.
- **What it does:** Required fields and format rules are enforced on save and on export, and the list of problems is navigable.
- **Rules and edge cases:**
  1. Required, date format, number range and max length are checked from the field definition.
  2. The problem list is a summary with links to each field, per A11-021.
  3. A radio group counts as filled when one option is chosen.
  4. A choice list with a value not in its options is flagged as changed by the reader.
  5. Validation never blocks reading or annotating.
- **Data:** field definitions from PFR-001.
- **API and events:** none.
- **UI:** problem summary above the page and inline marks.
- **Repo placement:** `packages/core/src/pdf/form-validate.ts` (new), tests `packages/core/tests/pdf-form-validate.test.ts` (new).
- **Dependencies:** PFR-002, A11-021.
- **Acceptance:**
  - [ ] Four rule types are enforced.
  - [ ] The summary links to fields.
  - [ ] A radio group counts as filled with one choice.
  - [ ] Validation never blocks reading.
- **Test plan:** fixture forms with each violation, e2e summary navigation, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no validation exists.
- **Arabic and RTL:** the summary and inline marks follow reading direction.

### PFR-006 Autofill from the vault and from a saved profile

- **Parent / sub-features:** PFR-002.
- **What it does:** Name, address and email fields can be filled from a user saved profile or from the vault, only on an explicit action, with a preview of what will be filled.
- **Rules and edge cases:**
  1. Autofill is triggered by a button, never automatically on open.
  2. The preview lists each field and the value that will be written.
  3. A field whose name does not match a known pattern is not filled.
  4. Vault values are written without ever being displayed in the UI.
  5. The user can undo an autofill in one action.
- **Data:** saved profile fields and vault references.
- **API and events:** `POST /api/documents/:id/fields/autofill`.
- **UI:** autofill button and preview sheet with a list.
- **Repo placement:** `packages/core/src/pdf/form-autofill.ts` (new), tests `packages/core/tests/pdf-autofill.test.ts` (new).
- **Dependencies:** PFR-002, vault integration.
- **Acceptance:**
  - [ ] Autofill is explicit only.
  - [ ] The preview lists every write.
  - [ ] Unknown field names are skipped.
  - [ ] Vault values are never displayed.
- **Test plan:** e2e autofill with a profile, vault fill test, manual undo.
- **Sources:** our design; vault access follows the vault rules, not a copy of values.
- **Baseline:** `[ ]` no autofill exists.
- **Arabic and RTL:** an Arabic address profile fills Arabic fields with the right direction.

### PFR-007 Printing and sharing a filled form

- **Parent / sub-features:** PFR-003, DSK-007.
- **What it does:** A filled form prints with values visible and shares as the filled copy when the user chooses, and the choice is stated on the button.
- **Rules and edge cases:**
  1. The print preview shows values and field outlines optionally.
  2. Sharing defaults to the original file, with a "filled copy" option.
  3. A share of a filled copy names it in the file name.
  4. A password protected form asks for the password before printing a filled copy.
  5. Nothing is uploaded for printing.
- **Data:** none.
- **API and events:** native print command.
- **UI:** print dialog with a values toggle and a share menu.
- **Repo placement:** `apps/native/src-tauri/src/print.rs` (new), tests `apps/web/tests/pdf-form-print.test.ts` (new).
- **Dependencies:** PFR-003, DSK-007.
- **Acceptance:**
  - [ ] Print shows values.
  - [ ] Share defaults to the original.
  - [ ] The filled copy is named.
  - [ ] No upload happens for printing.
- **Test plan:** print comparison, manual share, network inspection.
- **Sources:** our design.
- **Baseline:** `[ ]` no print path exists.
- **Arabic and RTL:** the printed form keeps Arabic values shaped and the dialog mirrors.

### PFR-008 Form data privacy and retention

- **Parent / sub-features:** PFR-002, RDX-001.
- **What it does:** Form values are private to the user, encrypted like other documents, and can be deleted without deleting the document.
- **Rules and edge cases:**
  1. Values are never included in a share of the document unless the user exports a filled copy.
  2. Deleting form values asks once and keeps annotations.
  3. Values are included in the data map from RDX-001 as their own category.
  4. A form value that looks like a card number or an ID is flagged with a warning, not stored differently.
  5. Values follow the item retention rules only if the user opts in; default is keep.
- **Data:** `pdf_form_values` rows.
- **API and events:** `DELETE /api/documents/:id/fields/values`.
- **UI:** privacy section on the item with the value category.
- **Repo placement:** `packages/core/src/pdf/form-privacy.ts` (new), tests `packages/core/tests/pdf-form-privacy.test.ts` (new).
- **Dependencies:** PFR-002, RDX-001.
- **Acceptance:**
  - [ ] Values are excluded from a plain share.
  - [ ] Deleting values keeps annotations.
  - [ ] The data map lists values as a category.
  - [ ] A sensitive looking value shows a warning.
- **Test plan:** share test, deletion test, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no form privacy rules exist.
- **Arabic and RTL:** the warning is translated and the item panel mirrors.
