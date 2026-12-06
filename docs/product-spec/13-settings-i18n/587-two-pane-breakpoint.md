# 13.587 Two pane breakpoint (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PGY-002, PGY-003, PGY-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PGY block: at what width two panes appear. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PGY-002 Switching

- **Parent / sub-features:** Settings -> Appearance -> Two pane breakpoint
- **What it does:** changes never lose the page.
- **Rules and edge cases:**
  1. Selection is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Switching behavior (unit tests).
  - [ ] Switching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List pane sits on the start side.

### PGY-003 Zoom

- **Parent / sub-features:** Settings -> Appearance -> Two pane breakpoint
- **What it does:** large text can switch to one pane.
- **Rules and edge cases:**
  1. No clipped content, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Zoom behavior (unit tests).
  - [ ] Zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List pane sits on the start side.

### PGY-004 Split view

- **Parent / sub-features:** Settings -> Appearance -> Two pane breakpoint
- **What it does:** the split view settings stay separate.
- **Rules and edge cases:**
  1. Settings are not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Split view behavior (unit tests).
  - [ ] Split view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List pane sits on the start side.
