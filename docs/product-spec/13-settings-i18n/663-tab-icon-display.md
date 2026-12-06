# 13.663 Tab icon display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RMG-002, RMG-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RMG block: whether tabs show small icons. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RMG-002 Not icon alone

- **Parent / sub-features:** Settings -> Appearance -> Tab icon display
- **What it does:** tabs always have text.
- **Rules and edge cases:**
  1. Names are shortened safely, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not icon alone behavior (unit tests).
  - [ ] Not icon alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.

### RMG-003 Consistency

- **Parent / sub-features:** Settings -> Appearance -> Tab icon display
- **What it does:** icons follow the icon style setting.
- **Rules and edge cases:**
  1. Style is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.
