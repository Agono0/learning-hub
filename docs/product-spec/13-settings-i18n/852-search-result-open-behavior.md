# 13.852 Search result open behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QSK-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QSK block: where a chosen result opens. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QSK-002 Orientation

- **Parent / sub-features:** Settings -> Search -> Search result open behavior
- **What it does:** back returns to the results.
- **Rules and edge cases:**
  1. Back behavior is tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; results.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Orientation behavior (unit tests).
  - [ ] Orientation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
