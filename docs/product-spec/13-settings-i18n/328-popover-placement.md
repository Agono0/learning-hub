# 13.328 Popover placement (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MBQ-002, MBQ-003, MBQ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MBQ block: where small floating panels open. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MBQ-002 Direction

- **Parent / sub-features:** Settings -> Interface -> Popovers
- **What it does:** popovers align with the reading direction.
- **Rules and edge cases:**
  1. Alignment follows the reading start side, tested.
  2. Arrows mirror, tested.
  3. Tests cover each, tested.
  4. Screen edges are respected, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alignment mirrors.

### MBQ-003 Dismissal

- **Parent / sub-features:** Settings -> Interface -> Popovers
- **What it does:** popovers close in clear ways.
- **Rules and edge cases:**
  1. Escape closes and returns focus, tested.
  2. Outside tap closes, tested.
  3. Tests cover each, tested.
  4. Focus stays inside while open, tested.
  5. A close button has a text name, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Dismissal behavior (unit tests).
  - [ ] Dismissal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Close button follows the reading direction.

### MBQ-004 Popover keyboard use

- **Parent / sub-features:** Settings -> Interface -> Popovers
- **What it does:** popovers work by keyboard.
- **Rules and edge cases:**
  1. Enter opens, tested.
  2. Tab moves inside, tested.
  3. Focus returns to the opener, tested.
  4. Screen readers hear the title, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Popover keyboard use behavior (unit tests).
  - [ ] Popover keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.
