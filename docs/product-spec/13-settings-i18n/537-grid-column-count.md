# 13.537 Grid column count (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KYS-002, KYS-003, KYS-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KYS block: how many columns a grid shows. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KYS-002 Small screens

- **Parent / sub-features:** Settings -> Appearance -> Grid column count
- **What it does:** columns drop on narrow screens.
- **Rules and edge cases:**
  1. A minimum width holds, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; grids.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Small screens behavior (unit tests).
  - [ ] Small screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.

### KYS-003 Large text

- **Parent / sub-features:** Settings -> Appearance -> Grid column count
- **What it does:** text size can reduce columns.
- **Rules and edge cases:**
  1. No clipped text, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; grids.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Large text behavior (unit tests).
  - [ ] Large text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.

### KYS-004 Order

- **Parent / sub-features:** Settings -> Appearance -> Grid column count
- **What it does:** reading order stays stable.
- **Rules and edge cases:**
  1. Order follows the grid reading order setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; grids.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Order behavior (unit tests).
  - [ ] Order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.
