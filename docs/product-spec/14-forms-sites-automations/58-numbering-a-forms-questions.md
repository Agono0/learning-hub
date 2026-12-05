# 14.58 Numbering a form's questions

Header: repo read at branch head `420ecfe8` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the small numbers beside the questions: whether they show, and how they behave when logic hides questions. Sections and pages are FFM-004 in `02-form-builder-and-fields.md`; conditional visibility is FFM-005; printing is `39-printing-a-blank-form.md` (PBF-001's family).

Read in the tree before writing:

- FFM-004 owns the form's structure; numbering is a display layer over that structure, never a field, and reordering renumbers automatically.
- FFM-005's conditional visibility is the hard case: a hidden question can hold a number the respondent never sees, and this file states which counting the form uses.
- PBF-001's printed sheet and the on-screen form must agree, because a respondent on the phone with the owner reads numbers aloud.

### QNUM-001 The owner can show question numbers, and renumbering is automatic on every edit

- **Parent / sub-features:** root of 14.58. Children QNUM-002 (numbering under conditional logic), QNUM-003 (the same numbers everywhere).
- **What it does:** A form setting shows a number beside each question; the numbers are assigned by position at render time and update automatically when questions move, appear or disappear.
- **Rules and edge cases:**
  - 1. Numbers are positional, assigned at render: insert a question at the top and every later number shifts, because a number that sticks to a question through reorders is an id wearing a count, and fields already have ids (FFM-002's family).
  - 2. The setting is one switch for the whole form, on by a stated default, because per-question numbering is a numbering system nobody can read aloud.
  - 3. Sections (FFM-004's family) do not restart the count by default; a continuous count is the default, with a per-section restart as a stated alternative, because "question 7" must mean one question on the whole form.
  - 4. The numbers are display-only: they never enter validation messages' structure, exports or the API, where fields are named by their ids, because a positional number in a stored record is a time bomb set by reordering (FFM-008's versioning discipline).
  - 5. A test reorders questions and asserts the renumbering.
  - 6. A test toggles per-section restart and asserts both countings.
  - 7. A test asserts exports and the API carry no positional numbers.
- **Data:** `forms.numbering` (`new` column: off, continuous, per-section), migration number placeholder.
- **API and events:** the form-settings write path. No new events.
- **UI:** the numbering switch in the builder's settings.
- **Repo placement:** `apps/flutter` builder and submitter views (`existing`), tests (`new`).
- **Dependencies:** FFM-002, FFM-004, FFM-008.
- **Acceptance:**
  - [ ] Positional numbers, automatic renumbering.
  - [ ] One form-wide switch.
  - [ ] Continuous default, per-section as stated alternative.
  - [ ] Display-only, never stored.
- **Test plan:** a reorder test; a restart test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no question numbering exists.
- **Arabic and RTL:** Numerals use the locale's digits; the numbers mirror with the page.

### QNUM-002 When logic hides a question, the respondent's numbers skip the hidden ones, and the owner can choose the other counting

- **Parent / sub-features:** QNUM-001. Children QNUM-002.1 (the two countings), QNUM-002.2 (the stated choice).
- **What it does:** With conditional logic hiding questions (FFM-005), the respondent sees numbers that skip what they will never see; the owner can instead choose static numbers that leave gaps, stated per form.
- **Rules and edge cases:**
  - 1. The default counting skips hidden questions: the respondent sees 1, 2, 3 with no gap, because a gap invites "did I miss one?" and the honest answer is no.
  - 2. The alternative counts statically: numbers are assigned as if all questions showed, leaving gaps when logic hides some, because a form whose respondents compare answers ("your 7 was my 9") needs numbers that mean the same question to everyone.
  - 3. The choice is per form, shown in the builder with a one-line explanation of who each counting serves, because the trade-off is real and the owner is the one who knows their respondents.
  - 4. The printed blank form (PBF-001's family) always uses static numbers with every question shown, and says so when the form's choice differs, because paper cannot skip.
  - 5. A test hides questions by logic and asserts the skip counting and the static counting.
  - 6. A test prints and asserts the static numbers with their note.
- **Data:** `forms.numbering_hidden` (`new` column: skip or static), migration number placeholder.
- **API and events:** none.
- **UI:** the counting choice under the numbering switch.
- **Repo placement:** `apps/flutter` submitter view (`existing`), tests (`new`).
- **Dependencies:** QNUM-001, FFM-005, PBF-001.
- **Acceptance:**
  - [ ] Skip counting by default.
  - [ ] Static counting as the stated alternative.
  - [ ] Print is always static, with a note.
- **Test plan:** a skip test; a print test.
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden-question numbering exists.
- **Arabic and RTL:** The explanation is translated.

### QNUM-003 Every surface that shows questions uses the same numbers: screen, print, and the inbox's question labels

- **Parent / sub-features:** QNUM-001. Children QNUM-003.1 (the surfaces), QNUM-003.2 (the disagreement rule).
- **What it does:** The submitter's screen, the printed sheet and the inbox's question labels (FRS-002's family) use the same static numbering, so a number said aloud means one question to everyone.
- **Rules and edge cases:**
  - 1. The inbox's response view labels answers with the same numbers the printed sheet uses (static, per QNUM-002 rule 4), because the owner reading a response aloud to a helper needs one numbering, not two.
  - 2. When the form uses skip counting for respondents, the inbox still shows static numbers with the form's choice noted, because the owner's context is the whole form, never one respondent's path through it.
  - 3. A form edited between a response and its reading keeps both stories straight: the inbox labels by the version's structure (FFM-008's family), because a response answers the questions as they were numbered when it was answered.
  - 4. A test asserts the inbox, the print and the static screen numbers agree.
  - 5. A test edits the form between submission and reading and asserts the version's numbering is used.
- **Data:** none beyond QNUM-001 and QNUM-002.
- **API and events:** none.
- **UI:** the inbox's question labels.
- **Repo placement:** `apps/flutter` inbox and print (`existing`), tests (`new`).
- **Dependencies:** QNUM-001, QNUM-002, FRS-002, FFM-008.
- **Acceptance:**
  - [ ] One static numbering across owner surfaces.
  - [ ] The respondent's counting choice is noted.
  - [ ] Versioned numbering for old responses.
- **Test plan:** an agreement test; a versioning test.
- **Sources:** our design.
- **Baseline:** `[ ]` no cross-surface numbering exists.
- **Arabic and RTL:** The note is translated.
