# 13.847 Search result snippet length (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: EAN-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the EAN block: how much text each result shows. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### EAN-002 Cuts

- **Parent / sub-features:** Settings -> Search -> Search result snippet length
- **What it does:** cuts happen at word ends.
- **Rules and edge cases:**
  1. Arabic letters are never split, tested.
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
  - [ ] Cuts behavior (unit tests).
  - [ ] Cuts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts happen at the end of the line in reading order.
