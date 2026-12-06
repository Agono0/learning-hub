# 13.383 Password strength meter (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XYD-002, XYD-003, XYD-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the XYD block: how password strength is shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XYD-002 Not color alone

- **Parent / sub-features:** Settings -> Privacy -> Password hints
- **What it does:** strength is a word, not only a color.
- **Rules and edge cases:**
  1. Words are weak, fair and strong, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### XYD-003 Advice

- **Parent / sub-features:** Settings -> Privacy -> Password hints
- **What it does:** advice is short and useful.
- **Rules and edge cases:**
  1. Tips are plain, tested.
  2. No forced character rules are shown as facts, tested.
  3. Tests cover each, tested.
  4. Tips can be hidden, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Advice behavior (unit tests).
  - [ ] Advice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### XYD-004 Privacy

- **Parent / sub-features:** Settings -> Privacy -> Password hints
- **What it does:** the check runs on the device.
- **Rules and edge cases:**
  1. The password is never sent for the meter, tested.
  2. The statement shows in text, tested.
  3. Tests cover each, tested.
  4. No password is stored by the meter, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
