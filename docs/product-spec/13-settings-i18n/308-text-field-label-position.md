# 13.308 Text field label position (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MFR-002, MFR-003, MFR-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MFR block: where field labels sit. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MFR-002 Inside labels

- **Parent / sub-features:** Settings -> Interface -> Text fields
- **What it does:** an inside label moves up when typing.
- **Rules and edge cases:**
  1. The label stays visible, tested.
  2. Movement follows the motion setting, tested.
  3. Tests cover each, tested.
  4. Placeholder is never the only label, tested.
  5. Screen readers hear the label, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Inside labels behavior (unit tests).
  - [ ] Inside labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label side follows the reading direction.

### MFR-003 Help text

- **Parent / sub-features:** Settings -> Interface -> Text fields
- **What it does:** help text shows under the field.
- **Rules and edge cases:**
  1. Help is text, tested.
  2. Help is linked to the field, tested.
  3. Help localizes, tested.
  4. Tests cover each, tested.
  5. Errors replace help in text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Help text behavior (unit tests).
  - [ ] Help text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help localizes.

### MFR-004 Field keyboard use

- **Parent / sub-features:** Settings -> Interface -> Text fields
- **What it does:** fields work by keyboard.
- **Rules and edge cases:**
  1. Tab order is logical, tested.
  2. Enter submits only single-field forms, tested.
  3. Focus ring is visible, tested.
  4. Autofill is kept, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Field keyboard use behavior (unit tests).
  - [ ] Field keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.
