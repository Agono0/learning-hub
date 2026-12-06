# 13.394 Print header and footer (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LRV-002, LRV-003, LRV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LRV block: what small lines print at the top and bottom. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LRV-002 Page numbers

- **Parent / sub-features:** Settings -> Data -> Print headers
- **What it does:** page numbers follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Format is page and total, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Page numbers behavior (unit tests).
  - [ ] Page numbers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### LRV-003 Position

- **Parent / sub-features:** Settings -> Data -> Print headers
- **What it does:** positions follow the reading direction.
- **Rules and edge cases:**
  1. Start and end sides mirror, tested.
  2. Center stays center, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Position behavior (unit tests).
  - [ ] Position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Positions mirror.

### LRV-004 Privacy

- **Parent / sub-features:** Settings -> Data -> Print headers
- **What it does:** headers hold no private data by default.
- **Rules and edge cases:**
  1. The learner's name is opt-in, tested.
  2. Wording is plain, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
