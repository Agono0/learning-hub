# 13.290 Required field marking (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XPG-001, XPG-002, XPG-003, XPG-004, XPG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the XPG block: how required and optional fields are marked. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XPG-001 Marking style

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** required fields show a word, a star or optional fields show a word.
- **Rules and edge cases:**
  1. Marking optional fields is the default, tested.
  2. The choice persists per device, tested.
  3. A preview form shows each, tested.
  4. Marks have text names, tested.
  5. A legend explains stars when used, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Marking style behavior (unit tests).
  - [ ] Marking style display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks sit at the end of the label in reading direction.

### XPG-002 Marking for screen readers

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** required state is programmatic.
- **Rules and edge cases:**
  1. The required attribute is set, tested.
  2. The word is spoken, tested.
  3. Optional is spoken only when marked, tested.
  4. Tests cover each, tested.
  5. Errors name the field, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** XPG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Marking for screen readers behavior (unit tests).
  - [ ] Marking for screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Words localize.

### XPG-003 Marking in groups

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** groups of fields share one note.
- **Rules and edge cases:**
  1. A group note replaces repeated marks, tested.
  2. The note is linked to the group, tested.
  3. Tests cover each, tested.
  4. Long forms keep the note visible, tested.
  5. No hidden required fields, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** XPG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Marking in groups behavior (unit tests).
  - [ ] Marking in groups display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### XPG-004 Marking and validation

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** validation runs on submit and on leaving a field.
- **Rules and edge cases:**
  1. No error before the learner types, tested.
  2. Errors clear when fixed, tested.
  3. Tests cover each, tested.
  4. No data is sent before submit, tested.
  5. Screen readers hear changes politely, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** XPG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Marking and validation behavior (unit tests).
  - [ ] Marking and validation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### XPG-005 Required marking reset

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** XPG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Required marking reset behavior (unit tests).
  - [ ] Required marking reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
