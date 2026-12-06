# 13.398 Chart pattern fills (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QDZ-002, QDZ-003, QDZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QDZ block: how chart areas are told apart. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QDZ-002 Table form

- **Parent / sub-features:** Settings -> Accessibility -> Charts
- **What it does:** every chart has a table form.
- **Rules and edge cases:**
  1. A link opens it, tested.
  2. The table is a real table, tested.
  3. Tests cover each, tested.
  4. Digits follow the numeral setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; charts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Table form behavior (unit tests).
  - [ ] Table form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### QDZ-003 Contrast

- **Parent / sub-features:** Settings -> Accessibility -> Charts
- **What it does:** patterns keep enough contrast.
- **Rules and edge cases:**
  1. Pairs are distinct in grayscale, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Legends match patterns, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; charts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QDZ-004 Print

- **Parent / sub-features:** Settings -> Accessibility -> Charts
- **What it does:** patterns survive printing.
- **Rules and edge cases:**
  1. Black and white print stays readable, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No color-only meaning, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; charts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
