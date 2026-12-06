# 13.511 Quick language switch (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RYZ-002, RYZ-003, RYZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RYZ block: whether a fast language toggle is shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RYZ-002 Languages

- **Parent / sub-features:** Settings -> Language -> Quick language switch
- **What it does:** the toggle lists chosen languages only.
- **Rules and edge cases:**
  1. The list comes from the language settings, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; language.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Languages behavior (unit tests).
  - [ ] Languages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout mirrors at once.

### RYZ-003 Names

- **Parent / sub-features:** Settings -> Language -> Quick language switch
- **What it does:** each language shows in its own script.
- **Rules and edge cases:**
  1. Names are not translated, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; language.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout mirrors at once.

### RYZ-004 State

- **Parent / sub-features:** Settings -> Language -> Quick language switch
- **What it does:** switching keeps the current page.
- **Rules and edge cases:**
  1. Direction updates at once, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; language.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] State behavior (unit tests).
  - [ ] State display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout mirrors at once.
