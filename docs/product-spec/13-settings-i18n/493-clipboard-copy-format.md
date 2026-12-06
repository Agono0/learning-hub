# 13.493 Clipboard copy format (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TZB-002, TZB-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TZB block: what formatting copied text carries. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TZB-002 Plain default

- **Parent / sub-features:** Settings -> Reading -> Clipboard copy format
- **What it does:** plain text avoids surprises.
- **Rules and edge cases:**
  1. Styles are opt in, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; copy.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Plain default behavior (unit tests).
  - [ ] Plain default display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction is preserved.

### TZB-003 Direction

- **Parent / sub-features:** Settings -> Reading -> Clipboard copy format
- **What it does:** Arabic text keeps its order.
- **Rules and edge cases:**
  1. Direction marks are not added silently, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; copy.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction is preserved.
