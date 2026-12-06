# 13.575 Recent language memory (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TKC-002, TKC-003, TKC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TKC block: whether language pickers remember recent choices. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TKC-002 Privacy

- **Parent / sub-features:** Settings -> Language -> Recent language memory
- **What it does:** recents stay on the device.
- **Rules and edge cases:**
  1. Clearing data resets them, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; pickers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List follows the reading direction.

### TKC-003 Names

- **Parent / sub-features:** Settings -> Language -> Recent language memory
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
- **Repo placement:** Settings -> Language; pickers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List follows the reading direction.

### TKC-004 Limit

- **Parent / sub-features:** Settings -> Language -> Recent language memory
- **What it does:** the list is short.
- **Rules and edge cases:**
  1. A maximum count is stated, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; pickers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Limit behavior (unit tests).
  - [ ] Limit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List follows the reading direction.
