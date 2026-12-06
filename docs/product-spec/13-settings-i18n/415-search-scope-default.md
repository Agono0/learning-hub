# 13.415 Search scope default (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MVB-002, MVB-003, MVB-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MVB block: where a search looks first. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MVB-002 Scope label

- **Parent / sub-features:** Settings -> Search -> Scope
- **What it does:** the scope is text near the field.
- **Rules and edge cases:**
  1. It can be changed in one action, tested.
  2. Tests cover each, tested.
  3. Spoken once, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; defaults.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Scope label behavior (unit tests).
  - [ ] Scope label display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### MVB-003 Memory

- **Parent / sub-features:** Settings -> Search -> Scope
- **What it does:** the last scope is remembered per device.
- **Rules and edge cases:**
  1. Reset is one action, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No scope data is shared, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; defaults.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MVB-004 Empty results

- **Parent / sub-features:** Settings -> Search -> Scope
- **What it does:** an empty result offers a wider scope.
- **Rules and edge cases:**
  1. The offer is a labeled button, tested.
  2. Tests cover each, tested.
  3. Focus is kept, tested.
  4. Wording is plain, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; defaults.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Empty results behavior (unit tests).
  - [ ] Empty results display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
