# 14.92 An internal note on a field

Header: repo read at branch head `54342bd4` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the owner's private remark on a field: visible in the builder, invisible to respondents, excluded from data. The builder is FFM-001's family; help text is 02's family; responses are FRS-001's family.

Read in the tree before writing:

- Help text (02) is for respondents; nothing lets the owner say "asked legal about this one, do not delete" where the next editor will see it. The rules are about never leaking into the public form or the data.

### IFN-001 A field carries one internal note, shown only in the builder, never rendered to respondents

- **Parent / sub-features:** root of 14.92, in FFM-001's editor family. Children IFN-002 (exclusions), IFN-003 (handling on copy and library).
- **What it does:** The field editor has a private note field; it shows as a small marker on the field in the builder and opens for editing there; the public form never renders it.
- **Rules and edge cases:**
  - 1. The note is plain text, capped short (a few hundred characters), because it is a margin remark, not documentation.
  - 2. The public form, the printed blank (39's family), the embed and the preview never carry the note, per the private-by-construction rule: it is never serialized into any respondent-facing payload, because a private note that rides the page source is a leak with extra steps.
  - 3. The marker shows on any field that has a note, because a note nobody can see exists is a note nobody maintains.
  - 4. The note edits in the builder with the ordinary save, no separate publish, per the builder's rules, because it is editor metadata like the label's key.
  - 5. A test sets a note and asserts its absence from the public render, the print and the embed payloads.
- **Data:** the note lives on the form schema per field (`new` property; no migration).
- **API and events:** the schema write path. Event `form.field_note_changed`.
- **UI:** the note editor and the field marker.
- **Repo placement:** core `packages/core/src/forms/editor.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-002.
- **Acceptance:**
  - [ ] Builder-only, marker shown.
  - [ ] Never in respondent payloads.
  - [ ] Short plain text.
- **Test plan:** a leak test across the three surfaces.
- **Sources:** our design.
- **Baseline:** `[ ]` no per-field private note exists.
- **Arabic and RTL:** The editor renders the note in its own direction.

### IFN-002 The note never enters responses, exports, the summary, search or automation - it is workspace metadata and nothing else

- **Parent / sub-features:** IFN-001. Children IFN-002.1 (the data exclusions), IFN-002.2 (the one place it helps).
- **What it does:** The note is excluded from every data surface: responses, exports, summaries, the respondent search; the builder's own field filter may match it.
- **Rules and edge cases:**
  - 1. No export carries the note, per the export family's plain-data rule (FRS-007's family), because the export is the form's data and the note is not the form's data.
  - 2. Automations never read it (no condition, no template variable), because a note that steers behavior is a hidden setting, and hidden settings are how forms surprise their own owners.
  - 3. The builder's field filter may match the note with the match marked, because "which field did legal flag" is the note's purpose and finding it is the point.
  - 4. A test asserts the note's absence from export and automation evaluation and its presence in the builder filter.
- **Data:** no new storage.
- **API and events:** none beyond the schema path.
- **UI:** the builder filter behavior.
- **Repo placement:** core `packages/core/src/forms/editor.ts` (`new`), tests (`new`).
- **Dependencies:** IFN-001, FRS-007.
- **Acceptance:**
  - [ ] Excluded from data surfaces.
  - [ ] Never steers automation.
  - [ ] Findable in the builder.
- **Test plan:** an exclusions test.
- **Sources:** our design.
- **Baseline:** `[ ]` no note behavior exists.
- **Arabic and RTL:** No new copy.

### IFN-003 The note rides duplication and the question library with its field, marked as internal on arrival

- **Parent / sub-features:** IFN-001. Children IFN-003.1 (copy behavior), IFN-003.2 (library behavior).
- **What it does:** Duplicating the field (DPQ-001's family) copies the note; library entries (QLB-001's family) carry the note, labeled as an internal note in the library preview.
- **Rules and edge cases:**
  - 1. Duplication copies the note unchanged, because the remark belongs with the field and a copy that drops it quietly loses the warning it carried.
  - 2. The library preview shows the note with an "internal note" label, per the library's transparency rules, because an owner importing a question deserves to see the remark that travels with it before, not after.
  - 3. The note stays private on every form the library entry lands in, per IFN-001 rule 2, because the library is a sharing mechanism for structure, not a publishing mechanism for remarks.
  - 4. A test duplicates and library-imports a noted field and asserts the note's presence and label.
- **Data:** no new storage.
- **API and events:** the duplicate and library paths.
- **UI:** the library preview's label.
- **Repo placement:** the editor and the library beside QLB-001's family, tests (`new`).
- **Dependencies:** IFN-001, DPQ-001, QLB-001.
- **Acceptance:**
  - [ ] Copies with the field.
  - [ ] Labeled in the library preview.
  - [ ] Private on arrival.
- **Test plan:** a carry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no note carry behavior exists.
- **Arabic and RTL:** The label is translated.
