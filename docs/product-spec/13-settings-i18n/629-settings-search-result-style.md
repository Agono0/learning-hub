# 13.629 Settings search result style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MHZ-002, MHZ-003, MHZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MHZ block: how settings search results look. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MHZ-002 Matching

- **Parent / sub-features:** Settings -> Reading -> Settings search result style
- **What it does:** matches follow the diacritic rule.
- **Rules and edge cases:**
  1. Rule is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; settings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Matching behavior (unit tests).
  - [ ] Matching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Path separator follows the reading direction [unverified].

### MHZ-003 Highlight

- **Parent / sub-features:** Settings -> Reading -> Settings search result style
- **What it does:** matches highlight the whole word.
- **Rules and edge cases:**
  1. Highlight follows the match highlight setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; settings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Highlight behavior (unit tests).
  - [ ] Highlight display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Path separator follows the reading direction [unverified].

### MHZ-004 Keyboard

- **Parent / sub-features:** Settings -> Reading -> Settings search result style
- **What it does:** results open by keyboard.
- **Rules and edge cases:**
  1. Focus lands on the setting, tested.
  2. Screen readers hear the path, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; settings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Path separator follows the reading direction [unverified].
