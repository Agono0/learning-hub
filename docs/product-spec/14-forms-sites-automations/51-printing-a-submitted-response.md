# 14.51 Printing a submitted response

Header: repo read at branch head `aed0a1e3` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the owner-side paper copy of one response: printed or saved as a document, for the filing cabinet that still runs half the world's offices. Printing a blank form is `39-printing-a-blank-form.md` (PBF-001's family); the response inbox is FRS-002's family; exporting responses in bulk is FRS-007.

Read in the tree before writing:

- PBF-001's family owns the blank-form print shape: the question sheet a person fills by hand. This file's sheet is the same layout with the answers in it, so the paper an office files matches the paper it handed out.
- FRS-002's inbox owns who may read a response; printing is reading, and the print carries the response's identifying header exactly as the inbox does.
- FRS-007's export is the bulk path; this file is deliberately one response at a time, because a print-all button is how filing cabinets become leaks.

### RPP-001 One response prints as the form's own sheet with its answers in place

- **Parent / sub-features:** root of 14.51. Children RPP-002 (what the sheet carries beyond the answers), RPP-003 (the honesty rules).
- **What it does:** From a response in the inbox, the owner can print or save one response as a document laid out like the form itself, with the respondent's answers in their questions' places.
- **Rules and edge cases:**
  - 1. The print layout is the blank form's own layout (PBF-001's family) with answers rendered in place, so paper in and paper out match, because an office that files a different shape than it issued loses the thread.
  - 2. The sheet carries the response's header exactly as the inbox shows it: the response's code (24's file), its submission time with its timezone, and its stated source, because a printed answer without its identity is a rumor on paper.
  - 3. One response per print: the action lives on the single response's view and there is no print-all, per FRS-007's rule that bulk leaves as data, because paper in bulk is a leak with no undo.
  - 4. Upload answers (43's file) print as their filename, size and type, never an inline image, because the sheet is a record, and a surprise photo in a shared tray is a privacy incident with staples.
  - 5. Ranking answers (RNK-001's family) print as the ordered list with position numbers; location answers (LCF-001's family) print as their text with the precision mark, because every field kind's printed shape follows its stored truth.
  - 6. A test prints each field kind and asserts the in-place answers and the kind-specific shapes.
  - 7. A test asserts the header matches the inbox exactly.
  - 8. A test asserts no print-all exists.
- **Data:** no new tables; the print reads the response through the inbox path.
- **API and events:** a `GET /api/forms/:id/responses/:rid/print` (`new`) rendering the sheet. No new events.
- **UI:** a print action on the response view.
- **Repo placement:** `apps/flutter` print sheet (`new`), core render (`new`), tests (`new`).
- **Dependencies:** PBF-001, FRS-002, FUL-001, RNK-001, LCF-001.
- **Acceptance:**
  - [ ] The form's own layout with answers in place.
  - [ ] The inbox header, exactly.
  - [ ] One response at a time, no bulk print.
  - [ ] Uploads print as metadata, never inline.
- **Test plan:** a per-kind test; a header test; a no-bulk test.
- **Sources:** our design.
- **Baseline:** `[ ]` no response print exists.
- **Arabic and RTL:** The sheet mirrors; mixed-direction answers keep their own direction inside their fields.

### RPP-002 The sheet states what it is: a copy of a stored response, when it was printed, and by whose hands

- **Parent / sub-features:** RPP-001. Children RPP-002.1 (the footer), RPP-002.2 (corrected and withdrawn responses).
- **What it does:** The printed sheet's footer names it a copy of the stored response, carries the print time, and, for corrected or withdrawn responses (16's file), states that status on the face of the sheet.
- **Rules and edge cases:**
  - 1. The footer states the sheet is a copy, with the print's own time and timezone, because a paper that outlives a correction must confess its age to whoever reads it later.
  - 2. A response that was corrected after submission (16's file) prints its current state with a stated line that a correction history exists, because a sheet that shows a corrected value without saying so hides the story.
  - 3. A withdrawn response refuses to print as a normal sheet: it prints only with a stated withdrawn banner, or not at all per the owner's retention state, because withdrawal (16's file) that stops at the screen and not the printer is a rule with a hole in it.
  - 4. The print action is recorded like other response reads (FRS-002's family discipline), with actor and time, because a print is a copy leaving the building and the record should say the door was used.
  - 5. A test prints a corrected response and asserts the correction line.
  - 6. A test prints a withdrawn response and asserts the banner.
  - 7. A test prints and asserts the read record.
- **Data:** none.
- **API and events:** the print route records the read. Events covered by the inbox's read record.
- **UI:** the footer's stated lines.
- **Repo placement:** `apps/flutter` print sheet (`new`), tests (`new`).
- **Dependencies:** RPP-001, FRS-002.
- **Acceptance:**
  - [ ] The footer confesses the sheet's age.
  - [ ] Corrections are stated on the face.
  - [ ] Withdrawn responses print only with the banner.
  - [ ] Prints are recorded reads.
- **Test plan:** a correction test; a withdrawn test; a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` no print provenance exists.
- **Arabic and RTL:** The footer is translated.

### RPP-003 The respondent never sees the owner's print, and the owner's print never invents data

- **Parent / sub-features:** RPP-001. Children RPP-003.1 (the boundary), RPP-003.2 (the rendering rule).
- **What it does:** The print is an owner-side action with no effect on the respondent; the sheet renders only what the stored response holds, with unanswered questions shown as unanswered.
- **Rules and edge cases:**
  - 1. Printing changes nothing the respondent sees: no message, no receipt, no state, per the owner-side-reading rule, because a respondent told "your response was printed" learns nothing but unease.
  - 2. Unanswered optional questions print as a stated blank with the question present, never omitted and never filled, per PBF-001's blank-shape honesty, because a sheet that hides empty questions reads as a complete answer.
  - 3. Answers truncated by the field's own limits print as stored, with no ellipsis added by the printer, because the sheet is a copy and a copy does not editorialize.
  - 4. The respondent's own copy of their answers remains the receipt email (28's file) and the data request (32's file); the print is not a respondent feature and never becomes one, because two print paths with different shapes is an argument waiting to happen.
  - 5. A test asserts the respondent's surfaces are untouched by a print.
  - 6. A test prints a partial response and asserts the stated blanks.
- **Data:** none.
- **API and events:** none beyond RPP-001.
- **UI:** none beyond RPP-001 and RPP-002.
- **Repo placement:** `apps/flutter` print sheet (`new`), tests (`new`).
- **Dependencies:** RPP-001, PBF-001.
- **Acceptance:**
  - [ ] The respondent never hears about a print.
  - [ ] Empty questions show as stated blanks.
  - [ ] No editorializing on the sheet.
  - [ ] Respondent copies stay where they live.
- **Test plan:** a boundary test; a blanks test.
- **Sources:** our design.
- **Baseline:** `[ ]` no such rules exist.
- **Arabic and RTL:** The blanks mark is translated.
