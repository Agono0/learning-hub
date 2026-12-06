# 13.321 Rating star style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DGP-002, DGP-003, DGP-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DGP block: how rating controls look. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DGP-002 Value text

- **Parent / sub-features:** Settings -> Interface -> Ratings
- **What it does:** the chosen value is also text.
- **Rules and edge cases:**
  1. Value is spoken, tested.
  2. Digits follow the numeral setting, tested.
  3. Words localize, tested.
  4. Tests cover each, tested.
  5. Color is not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Value text behavior (unit tests).
  - [ ] Value text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### DGP-003 Rating keyboard use

- **Parent / sub-features:** Settings -> Interface -> Ratings
- **What it does:** ratings work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys change the value, tested.
  2. Home and End go to the ends, tested.
  3. Focus ring is visible, tested.
  4. Value is spoken, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Rating keyboard use behavior (unit tests).
  - [ ] Rating keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### DGP-004 Half steps

- **Parent / sub-features:** Settings -> Interface -> Ratings
- **What it does:** half values are optional.
- **Rules and edge cases:**
  1. Whole values are the default, tested.
  2. Half steps are a choice, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Half steps behavior (unit tests).
  - [ ] Half steps display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fill follows the reading direction.
