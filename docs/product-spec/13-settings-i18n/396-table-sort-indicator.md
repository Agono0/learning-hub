# 13.396 Table sort indicator (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NBV-002, NBV-003, NBV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NBV block: how sorted columns are marked. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NBV-002 Spoken state

- **Parent / sub-features:** Settings -> Interface -> Tables
- **What it does:** sort state is spoken.
- **Rules and edge cases:**
  1. Ascending and descending are words, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken state behavior (unit tests).
  - [ ] Spoken state display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NBV-003 Arrow direction

- **Parent / sub-features:** Settings -> Interface -> Tables
- **What it does:** arrows are clear in both directions.
- **Rules and edge cases:**
  1. Up and down are unambiguous, tested.
  2. Shapes differ, not only color, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arrow direction behavior (unit tests).
  - [ ] Arrow direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NBV-004 Keyboard use

- **Parent / sub-features:** Settings -> Interface -> Tables
- **What it does:** headers sort by keyboard.
- **Rules and edge cases:**
  1. Enter or Space sorts, tested.
  2. Focus ring is visible, tested.
  3. Tests cover each, tested.
  4. Order resets in one action, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard use behavior (unit tests).
  - [ ] Keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Header order follows the reading direction.
