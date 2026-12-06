# 13.595 Cursor hide while typing (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GYR-002, GYR-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GYR block: whether the mouse pointer hides while typing. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GYR-002 Return

- **Parent / sub-features:** Settings -> Accessibility -> Cursor hide while typing
- **What it does:** moving the mouse brings it back at once.
- **Rules and edge cases:**
  1. No lag, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Return behavior (unit tests).
  - [ ] Return display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GYR-003 Low vision

- **Parent / sub-features:** Settings -> Accessibility -> Cursor hide while typing
- **What it does:** users who need the pointer can keep it.
- **Rules and edge cases:**
  1. Keep is one choice, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Low vision behavior (unit tests).
  - [ ] Low vision display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
