# 13.315 Progress bar style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VQD-002, VQD-003, VQD-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VQD block: how bars that show progress look. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VQD-002 Percent text

- **Parent / sub-features:** Settings -> Interface -> Progress bars
- **What it does:** the percent shows as text.
- **Rules and edge cases:**
  1. Text sits beside the bar, tested.
  2. Digits follow the numeral setting, tested.
  3. Screen readers hear the value, tested.
  4. Tests cover each, tested.
  5. Unknown progress says so, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Percent text behavior (unit tests).
  - [ ] Percent text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### VQD-003 Fill direction

- **Parent / sub-features:** Settings -> Interface -> Progress bars
- **What it does:** the bar fills in the reading direction.
- **Rules and edge cases:**
  1. Fill starts on the reading start side, tested.
  2. Rings fill clockwise in every locale, tested.
  3. Tests cover each, tested.
  4. Direction is previewed, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Fill direction behavior (unit tests).
  - [ ] Fill direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fill mirrors.

### VQD-004 Motion

- **Parent / sub-features:** Settings -> Interface -> Progress bars
- **What it does:** fill follows the motion setting.
- **Rules and edge cases:**
  1. Reduced motion removes animation, tested.
  2. Value updates stay, tested.
  3. Tests cover each, tested.
  4. No flashing, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
