# 13.325 Date range selection (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JRD-002, JRD-003, JRD-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JRD block: how a start and end date are chosen. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JRD-002 Range text

- **Parent / sub-features:** Settings -> Interface -> Date ranges
- **What it does:** the chosen range is text.
- **Rules and edge cases:**
  1. Start and end are spoken, tested.
  2. Formats follow the date format setting, tested.
  3. Tests cover each, tested.
  4. Invalid order shows a plain message, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Range text behavior (unit tests).
  - [ ] Range text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates follow the chosen calendar.

### JRD-003 Range keyboard use

- **Parent / sub-features:** Settings -> Interface -> Date ranges
- **What it does:** ranges work by keyboard.
- **Rules and edge cases:**
  1. Enter sets the start then the end, tested.
  2. Escape cancels, tested.
  3. Focus ring is visible, tested.
  4. Tests cover each key, tested.
  5. Arrow keys follow the reading direction, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Range keyboard use behavior (unit tests).
  - [ ] Range keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### JRD-004 Presets

- **Parent / sub-features:** Settings -> Interface -> Date ranges
- **What it does:** common ranges are one action.
- **Rules and edge cases:**
  1. Presets are text buttons, tested.
  2. Presets localize, tested.
  3. Tests cover each, tested.
  4. Week start follows the setting, tested.
  5. Presets can be hidden, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Presets behavior (unit tests).
  - [ ] Presets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Week start follows the setting.
