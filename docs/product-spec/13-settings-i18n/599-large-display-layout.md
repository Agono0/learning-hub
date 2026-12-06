# 13.599 Large display layout (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LDW-002, LDW-003, LDW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LDW block: how screens lay out on a very large display. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LDW-002 Line length

- **Parent / sub-features:** Settings -> Appearance -> Large display layout
- **What it does:** lines stay within the line length setting.
- **Rules and edge cases:**
  1. Setting is not changed here, tested.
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
  - [ ] Line length behavior (unit tests).
  - [ ] Line length display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.

### LDW-003 Distance

- **Parent / sub-features:** Settings -> Appearance -> Large display layout
- **What it does:** text stays legible from afar.
- **Rules and edge cases:**
  1. Minimum size follows the text size floor, tested.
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
  - [ ] Distance behavior (unit tests).
  - [ ] Distance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.

### LDW-004 Input

- **Parent / sub-features:** Settings -> Appearance -> Large display layout
- **What it does:** touch and remote input both work.
- **Rules and edge cases:**
  1. Focus order is stable, tested.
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
  - [ ] Input behavior (unit tests).
  - [ ] Input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.
