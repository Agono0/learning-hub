# 13.597 Fullscreen reading behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JBT-002, JBT-003, JBT-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JBT block: how full screen reading looks. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JBT-002 Exit

- **Parent / sub-features:** Settings -> Reading -> Fullscreen reading behavior
- **What it does:** exit is always one action.
- **Rules and edge cases:**
  1. A key and a button both work, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Exit behavior (unit tests).
  - [ ] Exit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JBT-003 Clock

- **Parent / sub-features:** Settings -> Reading -> Fullscreen reading behavior
- **What it does:** system time is not hidden by the app.
- **Rules and edge cases:**
  1. The device status stays reachable, tested.
  2. The note is plain text [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Clock behavior (unit tests).
  - [ ] Clock display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JBT-004 Focus

- **Parent / sub-features:** Settings -> Reading -> Fullscreen reading behavior
- **What it does:** focus is never lost on entering.
- **Rules and edge cases:**
  1. Focus moves to the text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Focus behavior (unit tests).
  - [ ] Focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
