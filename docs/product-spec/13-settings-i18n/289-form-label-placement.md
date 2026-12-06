# 13.289 Form field label placement (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WKF-001, WKF-002, WKF-003, WKF-004, WKF-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WKF block: where labels sit relative to fields. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WKF-001 Label placement choices

- **Parent / sub-features:** Settings -> Interface -> Forms
- **What it does:** labels sit above fields or beside them.
- **Rules and edge cases:**
  1. Above is the default, tested.
  2. Beside applies only on wide screens, tested.
  3. The choice persists per device, tested.
  4. A preview form shows each, tested.
  5. Labels are always real labels, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Label placement choices behavior (unit tests).
  - [ ] Label placement choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Beside means the reading-start side.

### WKF-002 Helper text

- **Parent / sub-features:** Settings -> Interface -> Forms
- **What it does:** helper text sits under fields.
- **Rules and edge cases:**
  1. Helper text is linked to the field for screen readers, tested.
  2. It never disappears on focus, tested.
  3. Long text wraps, tested.
  4. Tests cover each, tested.
  5. Errors replace helper text only while shown, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** WKF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Helper text behavior (unit tests).
  - [ ] Helper text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WKF-003 Field errors

- **Parent / sub-features:** Settings -> Interface -> Forms
- **What it does:** errors name the field and the fix.
- **Rules and edge cases:**
  1. Errors show next to the field, tested.
  2. A summary lists errors at the top, tested.
  3. Focus moves to the summary on submit, tested.
  4. Colors are not the only cue, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** WKF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Field errors behavior (unit tests).
  - [ ] Field errors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WKF-004 Autofill and paste

- **Parent / sub-features:** Settings -> Interface -> Forms
- **What it does:** fields allow paste and autofill.
- **Rules and edge cases:**
  1. No paste blocking, tested.
  2. Autocomplete hints are set, tested.
  3. Passwords work with managers, tested.
  4. Tests cover each, tested.
  5. Numbers accept both digit sets where relevant, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** WKF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Autofill and paste behavior (unit tests).
  - [ ] Autofill and paste display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits in either set are read.

### WKF-005 Form settings reset

- **Parent / sub-features:** Settings -> Interface -> Forms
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
- **Dependencies:** WKF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Form settings reset behavior (unit tests).
  - [ ] Form settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
