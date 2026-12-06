# 13.772 Shortcut tile label position (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FQX-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FQX block: where a tile label sits. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FQX-002 Space

- **Parent / sub-features:** Settings -> Home -> Shortcut tile label position
- **What it does:** long labels wrap safely.
- **Rules and edge cases:**
  1. No clipped text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Home; tiles.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Space behavior (unit tests).
  - [ ] Space display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Beside means on the reading end side of the icon.
