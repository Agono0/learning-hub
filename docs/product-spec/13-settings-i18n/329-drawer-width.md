# 13.329 Drawer width (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NCZ-002, NCZ-003, NCZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NCZ block: how wide side panels are. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NCZ-002 Open side

- **Parent / sub-features:** Settings -> Interface -> Drawers
- **What it does:** drawers open from the reading start side.
- **Rules and edge cases:**
  1. Side follows the reading direction, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Small screens use full width, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Open side behavior (unit tests).
  - [ ] Open side display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side mirrors.

### NCZ-003 Drawer focus

- **Parent / sub-features:** Settings -> Interface -> Drawers
- **What it does:** focus stays inside an open drawer.
- **Rules and edge cases:**
  1. Focus moves in on open, tested.
  2. Escape closes and returns focus, tested.
  3. Tab wraps inside, tested.
  4. Screen readers hear the title, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Drawer focus behavior (unit tests).
  - [ ] Drawer focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### NCZ-004 Content behind

- **Parent / sub-features:** Settings -> Interface -> Drawers
- **What it does:** the page behind is dimmed or pushed.
- **Rules and edge cases:**
  1. Dim is the default [unverified], tested.
  2. Pushed layout is a choice, tested.
  3. Tests cover each, tested.
  4. Scroll behind is locked while open, tested.
  5. Zoom keeps the drawer usable, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Content behind behavior (unit tests).
  - [ ] Content behind display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Push side follows the reading direction.
