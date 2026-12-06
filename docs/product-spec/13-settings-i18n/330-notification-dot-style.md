# 13.330 Notification dot style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PDW-002, PDW-003, PDW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PDW block: how small unread markers look. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PDW-002 Spoken form

- **Parent / sub-features:** Settings -> Interface -> Indicators
- **What it does:** unread state is spoken.
- **Rules and edge cases:**
  1. The marker has a text name, tested.
  2. Counts are spoken, tested.
  3. Tests cover each, tested.
  4. Digits follow the numeral setting, tested.
  5. Color is not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### PDW-003 Count cap

- **Parent / sub-features:** Settings -> Interface -> Indicators
- **What it does:** large counts are capped.
- **Rules and edge cases:**
  1. The cap is shown as text, tested.
  2. Tests cover each, tested.
  3. Digits follow the numeral setting, tested.
  4. Exact count is on the list, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Count cap behavior (unit tests).
  - [ ] Count cap display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### PDW-004 Marker position

- **Parent / sub-features:** Settings -> Interface -> Indicators
- **What it does:** markers sit on the reading end corner.
- **Rules and edge cases:**
  1. Position mirrors, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. The target stays touch safe, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Marker position behavior (unit tests).
  - [ ] Marker position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position mirrors.
