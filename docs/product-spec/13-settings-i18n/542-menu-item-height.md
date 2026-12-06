# 13.542 Menu item height (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QFY-002, QFY-003, QFY-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QFY block: how tall menu rows are. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QFY-002 Touch

- **Parent / sub-features:** Settings -> Accessibility -> Menu item height
- **What it does:** tall rows meet the minimum target.
- **Rules and edge cases:**
  1. Compact never goes below the minimum, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Touch behavior (unit tests).
  - [ ] Touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icons sit on the start side.

### QFY-003 Text size

- **Parent / sub-features:** Settings -> Accessibility -> Menu item height
- **What it does:** large text grows the rows.
- **Rules and edge cases:**
  1. No clipped labels, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Text size behavior (unit tests).
  - [ ] Text size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icons sit on the start side.

### QFY-004 Consistency

- **Parent / sub-features:** Settings -> Accessibility -> Menu item height
- **What it does:** all menus share one height.
- **Rules and edge cases:**
  1. Context menus follow the same rule, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icons sit on the start side.
