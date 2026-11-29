# 14.68 A terms acceptance field

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the checkbox with teeth: "I agree to the terms." The field model is FFM-001's family; the response record is FRS-001's family; export is FRS-007.

Read in the tree before writing:

- FFM-002's choice fields cover ordinary checkboxes; a terms field differs in one way that matters: it is evidence. The answer must record what was agreed to, not only that a box was ticked.

### CNS-001 A terms field records the acceptance and the exact text accepted, versioned with the response

- **Parent / sub-features:** root of 14.68, in FFM-002's field-picker family. Children CNS-002 (editing terms after responses exist), CNS-003 (the evidence in export).
- **What it does:** The owner writes the terms text or links it; the respondent must tick the box to submit; the response stores the tick and a copy of the text as shown at that moment.
- **Rules and edge cases:**
  - 1. The response stores the acceptance plus a verbatim copy of the terms text (or the linked URL and its stated version) as presented at submit time, because a tick without the text proves agreement to something nobody can produce.
  - 2. The field is always required and always a single checkbox, stated as such in the builder, because an optional agreement is no agreement and a multi-box terms field is a dark pattern kit.
  - 3. The text renders beside the box in full or behind a stated link, never only as a tooltip, because terms that must be hovered to read were not shown.
  - 4. The box starts unticked on every load, never pre-ticked, because a pre-ticked box is the owner answering on the respondent's behalf.
  - 5. The submit refusal names the field plainly when unticked, per FFM-002's own-words rule.
  - 6. A test submits unticked and ticked and asserts the refusal and the stored acceptance with its text copy.
  - 7. A test asserts the stored text matches what was rendered at submit.
- **Data:** the response value stores the tick and the terms snapshot (text or URL plus version) in the existing response value payload.
- **API and events:** the response submit path (FRS-001's family).
- **UI:** the checkbox with its terms display on the form; the builder's text editor for the terms.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FRS-001.
- **Acceptance:**
  - [ ] Text snapshot stored with the tick.
  - [ ] Always required, never pre-ticked.
  - [ ] Terms shown in full or behind a stated link.
- **Test plan:** a submit test; a snapshot test.
- **Sources:** our design.
- **Baseline:** `[ ]` no terms type exists in FFM-002's list.
- **Arabic and RTL:** The terms text is the owner's own words, never machine-translated, and the checkbox line mirrors.

### CNS-002 Editing the terms after responses exist versions the change and never touches stored acceptances

- **Parent / sub-features:** CNS-001. Children CNS-002.1 (the version bump), CNS-002.2 (the split in the inbox).
- **What it does:** Changing the terms text starts a new stated version; old responses keep the snapshot they accepted, and the inbox can tell the versions apart.
- **Rules and edge cases:**
  - 1. Each edit of the terms text increments a stated version on the field, per the form's versioning discipline (FFM-008's family), because silent text changes make every stored acceptance point at words it never saw.
  - 2. Stored acceptances are never rewritten: a response keeps the text it accepted, because the snapshot is the evidence and editing evidence is the one thing worse than having none.
  - 3. The inbox and export can group or filter acceptances by version, because "who agreed to the current terms" is the question this field exists to answer.
  - 4. The owner is shown, when editing, how many responses hold older versions, because the number decides whether a re-consent ask is worth its annoyance, and the owner should see it before choosing.
  - 5. A test edits the text, submits a new response and asserts both versions stored apart.
  - 6. A test filters the inbox by version.
- **Data:** the field's terms version on the form schema; snapshots on responses (CNS-001).
- **API and events:** the builder write path. Event `form.terms.versioned`.
- **UI:** the builder's edit note with the older-version count; the inbox version filter.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), the inbox filter, tests (`new`).
- **Dependencies:** CNS-001, FFM-008, FRS-002.
- **Acceptance:**
  - [ ] Edits version, never rewrite.
  - [ ] Version filtering in inbox and export.
  - [ ] The older-version count is shown.
- **Test plan:** a versioning test; a filter test.
- **Sources:** our design.
- **Baseline:** `[ ]` no terms versioning exists.
- **Arabic and RTL:** The version labels and counts are translated and mirrored.

### CNS-003 The export carries the acceptance and its version, plainly labeled as evidence, not a bare "true"

- **Parent / sub-features:** CNS-001. Children CNS-003.1 (the export shape), CNS-003.2 (stated limits).
- **What it does:** Exported responses carry the acceptance state, the terms version and the snapshot (or its reference) as stated columns, with a note that the export is a copy of records, not proof of identity.
- **Rules and edge cases:**
  - 1. The columns are acceptance, version and the snapshot text or reference, per FRS-007's one-column-per-fact discipline, because a single "agreed: true" cell throws away the two facts that make it worth anything.
  - 2. The export names what the record is: a tick tied to a response, with the response's stated submitter facts (FRS-006's family), and nothing more, because a checkbox is not an identity check and the export must not read like one.
  - 3. When the snapshot is large, the export carries its hash plus a reference, with the full text in the bytes archive option, matching FRS-007 rule 8's reference-plus-archive shape.
  - 4. A test exports and asserts the three columns and the note.
  - 5. A test exports a large snapshot and asserts the hash-plus-reference shape.
- **Data:** no new storage.
- **API and events:** the export read path.
- **UI:** the export columns and the note line.
- **Repo placement:** export shaping beside FRS-007, tests (`new`).
- **Dependencies:** CNS-001, CNS-002, FRS-006, FRS-007.
- **Acceptance:**
  - [ ] Three stated columns.
  - [ ] The record's limits named.
  - [ ] Large snapshots by reference.
- **Test plan:** an export test; a large-snapshot test.
- **Sources:** our design.
- **Baseline:** `[ ]` no terms export shape exists.
- **Arabic and RTL:** The note is translated; snapshots keep their original script.
