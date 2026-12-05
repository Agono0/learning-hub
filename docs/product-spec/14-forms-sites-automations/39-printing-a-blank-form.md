# 14.39 Printing a blank form

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the paper twin: a printable blank version of a form for clipboards, classrooms and places with no signal. Printing a deck is `32-printing-a-deck.md` in area 10; the form and its fields are `02-form-builder-and-fields.md` (FFM-001's family); the confirmation page's print behavior is `26-the-confirmation-page-after-submit.md`. A blank form collects nothing; PBF-003 says what happens when paper answers come back.

Read in the tree before writing:

- The form document holds every field with its labels, help text and choices; the print view renders from the same document, so no second authoring path exists.
- Conditional logic (FFM-004) cannot run on paper; the print view's rule for conditional fields is stated in PBF-002.
- Multi-language forms (MLT-001's family) print one language per run, chosen at print time.

### PBF-001 Any form can be printed blank: every field, its choices and its help text, on paper

- **Parent / sub-features:** root of 14.39. Children PBF-002 (what paper cannot do), PBF-003 (the way back from paper).
- **What it does:** The owner's form menu offers print; the print view lays out every field in order with its label, choices, and help text, formatted for paper in the form's own language.
- **Rules and edge cases:**
  - 1. The print view renders from the published form document: fields in order, choices as checkboxes or lines, help text in place, page breaks (PAG-001's family) as section headings.
  - 2. Multi-language forms pick one language at print time (MLT-001's family), because a bilingual print layout serves neither reader.
  - 3. Required fields carry their mark, and choice fields print all their options, because paper gives no validation and the respondent needs the whole menu.
  - 4. The form's title, description and the owner's stated respondent-facing notices print at the top, including the privacy line (RDR-001's family), because paper respondents keep every right digital ones have.
  - 5. The print view is ordinary print output: no watermark, no tracking marks, no per-copy codes, because paper is paper.
  - 6. A test prints a form with every field type and asserts the layout per type.
  - 7. A test prints each language of a two-language form and asserts the pick.
  - 8. A test asserts the privacy line prints.
- **Data:** no new data; the print view reads the form document.
- **API and events:** `GET /api/forms/:id/print` (`new`). No events.
- **UI:** the print action and the print view.
- **Repo placement:** core `packages/core/src/forms/print-blank.ts` (`new`), print stylesheet (`new`), tests (`new`).
- **Dependencies:** FFM-001, MLT-001, RDR-001.
- **Acceptance:**
  - [ ] Every field type lays out with choices and help text.
  - [ ] One language per print, chosen.
  - [ ] Required marks and all options print.
  - [ ] The privacy line prints.
  - [ ] No watermarks or tracking marks.
- **Test plan:** a per-type layout test; a language test; a privacy-line test.
- **Sources:** our design.
- **Baseline:** `[ ]` no blank print exists.
- **Arabic and RTL:** The print layout mirrors; Arabic choice lists print in reading order.

### PBF-002 Paper cannot branch, so conditional fields print with their condition in words

- **Parent / sub-features:** PBF-001. Children PBF-002.1 (conditions on paper), PBF-002.2 (what never prints).
- **What it does:** Fields that appear only under a condition print with their condition written above them; fields no respondent can see never print.
- **Rules and edge cases:**
  - 1. A conditional field prints with its condition as an instruction line above it, in the printed language, because paper cannot evaluate "if you answered yes" but the respondent can read it.
  - 2. The instruction is generated from the condition in plain words, and the owner can edit it per field, because generated conditions sometimes need a human verb.
  - 3. Hidden-from-respondent data never prints: field keys, internal notes, and the answer key (QZK-001's family) are owner-side and stay off the paper.
  - 4. File-upload fields print as a line naming what to attach, because paper cannot receive a file but the instruction can travel.
  - 5. Time-slot fields (TSL-001's family) print their slots with a checkbox each and no capacities, because the paper cannot know what is full; the owner manages paper picks by hand.
  - 6. A test prints a form with conditions and asserts the instruction lines and their editability.
  - 7. A test asserts keys, notes and the answer key never print.
  - 8. A test prints upload and slot fields and asserts their paper forms.
- **Data:** the optional per-field instruction override (`new` config on the field), migration number placeholder only if stored.
- **API and events:** part of PBF-001's route. No new events.
- **UI:** the instruction lines in the print view and their editor.
- **Repo placement:** core `packages/core/src/forms/print-blank.ts` (`new`), tests (`new`).
- **Dependencies:** PBF-001, FFM-004, QZK-001, TSL-001.
- **Acceptance:**
  - [ ] Conditions print as editable instruction lines.
  - [ ] Owner-side data never prints.
  - [ ] Uploads print as attach instructions.
  - [ ] Slots print without capacities, stated.
- **Test plan:** a condition test; a no-leak test; a special-fields test.
- **Sources:** our design.
- **Baseline:** `[ ]` no print rules exist.
- **Arabic and RTL:** Instruction lines are generated in the printed language.

### PBF-003 Paper answers come back by hand: the owner enters them as ordinary responses

- **Parent / sub-features:** PBF-001. Children PBF-003.1 (manual entry), PBF-003.2 (the mark).
- **What it does:** There is no scanning and no import: the owner keys paper answers into the form as responses, and those responses carry a paper mark.
- **Rules and edge cases:**
  - 1. Manual entry opens the form's own fields in the owner's inbox with an enter-response action, so the entry path is the same validation the respondent would meet (FFM-003), never a side door.
  - 2. A manually entered response carries a stated mark, visible in the inbox and the export, because paper-sourced rows are a different kind of evidence.
  - 3. Manual entry respects the form's own gates: a closed form refuses entry (FRS-008's family), an approval-gated form takes the entry as pending like any other (APR-001's family), and slot capacities apply (TSL-002's family).
  - 4. There is no bulk paper entry and no CSV back-door through this file; the import rules live in their own files and this one adds nothing to them.
  - 5. The confirmation and receipt paths do not fire for manual entries, because the respondent is not at the screen; the mark records why.
  - 6. A test enters a response by hand and asserts validation, the mark, and the closed-form refusal.
  - 7. A test asserts approval-gated entries arrive pending and slots enforce capacity.
  - 8. A test asserts no receipt fires and the mark says why.
- **Data:** `submissions.entered_manually` (`new` column), migration number placeholder.
- **API and events:** `POST /api/forms/:id/submissions/manual` (`new`). Events `form.submission.entered`.
- **UI:** the enter-response action in the inbox.
- **Repo placement:** core `packages/core/src/forms/print-blank.ts` (`new`), inbox (exists, touched), tests (`new`).
- **Dependencies:** PBF-001, FFM-003, FRS-008, APR-001, TSL-002.
- **Acceptance:**
  - [ ] Entry walks the ordinary validation.
  - [ ] The paper mark shows in inbox and export.
  - [ ] Closed, gated and capacity rules all apply.
  - [ ] No bulk or CSV path here.
  - [ ] No receipts fire, marked why.
- **Test plan:** an entry test; a gates test; a no-receipt test.
- **Sources:** our design.
- **Baseline:** `[ ]` no manual entry exists.
- **Arabic and RTL:** The entry form and the mark are translated.
