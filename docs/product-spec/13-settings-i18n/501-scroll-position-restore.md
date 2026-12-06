# 13.501 Scroll position restore (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DLM-002, DLM-003, DLM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DLM block: whether a page returns to where you left it. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DLM-002 Back navigation

- **Parent / sub-features:** Settings -> Reading -> Scroll position restore
- **What it does:** going back returns to the same spot.
- **Rules and edge cases:**
  1. The rule is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Back navigation behavior (unit tests).
  - [ ] Back navigation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DLM-003 Changed content

- **Parent / sub-features:** Settings -> Reading -> Scroll position restore
- **What it does:** changed pages fall back to the top.
- **Rules and edge cases:**
  1. No jump to a wrong spot, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Changed content behavior (unit tests).
  - [ ] Changed content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DLM-004 Privacy

- **Parent / sub-features:** Settings -> Reading -> Scroll position restore
- **What it does:** positions stay on the device.
- **Rules and edge cases:**
  1. Clearing data resets them, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
