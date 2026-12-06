# 13.593 Context menu trigger (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DWP-002, DWP-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DWP block: how the context menu opens. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DWP-002 Keyboard

- **Parent / sub-features:** Settings -> Accessibility -> Context menu trigger
- **What it does:** a key opens the menu.
- **Rules and edge cases:**
  1. The key is listed in help, tested.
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
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Menu opens toward the reading direction.

### DWP-003 Touch

- **Parent / sub-features:** Settings -> Accessibility -> Context menu trigger
- **What it does:** long press follows the long press duration.
- **Rules and edge cases:**
  1. Duration is not changed here, tested.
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
- **Arabic and RTL:** Menu opens toward the reading direction.
