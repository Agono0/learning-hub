# 13.407 Weekday label length (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CQM-002, CQM-003, CQM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CQM block: how weekday names are cut. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CQM-002 Clarity

- **Parent / sub-features:** Settings -> Language -> Weekdays
- **What it does:** short forms stay unambiguous.
- **Rules and edge cases:**
  1. One-letter forms are never used alone for screen readers, tested.
  2. Full name is the accessible name, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### CQM-003 Week start

- **Parent / sub-features:** Settings -> Language -> Weekdays
- **What it does:** order follows the week start setting.
- **Rules and edge cases:**
  1. Order is stated in text, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Grids mirror in right-to-left locales, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Week start behavior (unit tests).
  - [ ] Week start display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Grids mirror.

### CQM-004 Width

- **Parent / sub-features:** Settings -> Language -> Weekdays
- **What it does:** labels fit the cell.
- **Rules and edge cases:**
  1. No clipping, tested.
  2. Wrap or switch form, tested.
  3. Tests cover each, tested.
  4. Zoom keeps it usable, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Width behavior (unit tests).
  - [ ] Width display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
