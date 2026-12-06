# 13.545 Scrollbar position (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TJC-002, TJC-003, TJC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TJC block: which side the scrollbar sits on. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TJC-002 Layout

- **Parent / sub-features:** Settings -> Accessibility -> Scrollbar position
- **What it does:** following the layout is tested in both directions.
- **Rules and edge cases:**
  1. Mirroring is checked, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Layout behavior (unit tests).
  - [ ] Layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar follows the reading direction.

### TJC-003 Touch

- **Parent / sub-features:** Settings -> Accessibility -> Scrollbar position
- **What it does:** the bar never covers controls.
- **Rules and edge cases:**
  1. Controls keep room, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Touch behavior (unit tests).
  - [ ] Touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar follows the reading direction.

### TJC-004 Visibility

- **Parent / sub-features:** Settings -> Accessibility -> Scrollbar position
- **What it does:** visibility stays a separate setting.
- **Rules and edge cases:**
  1. Visibility is not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Visibility behavior (unit tests).
  - [ ] Visibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar follows the reading direction.
