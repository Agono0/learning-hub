# 13.1002 Mixed direction text isolation (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LAY-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LAY block: how embedded foreign words are isolated. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LAY-002 Direction

- **Parent / sub-features:** Settings -> Interface -> Mixed direction text isolation
- **What it does:** order of words stays readable.
- **Rules and edge cases:**
  1. Neutral characters are tested, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
