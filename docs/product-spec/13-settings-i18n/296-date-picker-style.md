# 13.296 Date picker style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HJM-001, HJM-002, HJM-003, HJM-004, HJM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HJM block: how date fields let the learner choose a date. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HJM-001 Picker style

- **Parent / sub-features:** Settings -> Interface -> Date picker
- **What it does:** date fields use a calendar popup, a typed field or three boxes.
- **Rules and edge cases:**
  1. Calendar popup with typing is the default, tested.
  2. Typed only is always available, tested.
  3. The choice persists per device, tested.
  4. A preview field shows each, tested.
  5. Every style works by keyboard, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Picker style behavior (unit tests).
  - [ ] Picker style display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Calendar grid follows the week start and reading direction.

### HJM-002 Typed date input

- **Parent / sub-features:** Settings -> Interface -> Date picker
- **What it does:** typed dates accept the chosen format.
- **Rules and edge cases:**
  1. Formats follow the date format setting, tested.
  2. Ambiguous input asks for a confirm, tested.
  3. Invalid dates show a plain message, tested.
  4. Digits in either set are read, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** HJM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Typed date input behavior (unit tests).
  - [ ] Typed date input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits in either set are read.

### HJM-003 Calendar popup keyboard use

- **Parent / sub-features:** Settings -> Interface -> Date picker
- **What it does:** the popup works by keyboard.
- **Rules and edge cases:**
  1. Arrow keys move by day and week, tested.
  2. Page keys move by month, tested.
  3. Escape closes and returns focus, tested.
  4. Screen readers hear the date, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** HJM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Calendar popup keyboard use behavior (unit tests).
  - [ ] Calendar popup keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### HJM-004 Date limits

- **Parent / sub-features:** Settings -> Interface -> Date picker
- **What it does:** fields show their allowed range.
- **Rules and edge cases:**
  1. Disabled days are marked with text, tested.
  2. Limits are announced, tested.
  3. Out-of-range input shows a clear message, tested.
  4. Tests cover each, tested.
  5. No limit hides the field, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** HJM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Date limits behavior (unit tests).
  - [ ] Date limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HJM-005 Date picker reset

- **Parent / sub-features:** Settings -> Interface -> Date picker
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
- **Dependencies:** HJM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Date picker reset behavior (unit tests).
  - [ ] Date picker reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
