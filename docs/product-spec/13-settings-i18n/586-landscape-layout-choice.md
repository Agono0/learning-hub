# 13.586 Landscape layout choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NFX-002, NFX-003, NFX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NFX block: how screens lay out when turned sideways. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NFX-002 Orientation

- **Parent / sub-features:** Settings -> Appearance -> Landscape layout choice
- **What it does:** the orientation lock stays separate.
- **Rules and edge cases:**
  1. Lock is not changed here, tested.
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
  - [ ] Orientation behavior (unit tests).
  - [ ] Orientation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Panes follow the reading direction.

### NFX-003 Keyboard

- **Parent / sub-features:** Settings -> Appearance -> Landscape layout choice
- **What it does:** the on-screen keyboard never hides the field.
- **Rules and edge cases:**
  1. Fields scroll into view, tested.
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
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Panes follow the reading direction.

### NFX-004 Text

- **Parent / sub-features:** Settings -> Appearance -> Landscape layout choice
- **What it does:** line length stays within the line length setting.
- **Rules and edge cases:**
  1. Limit is not changed here, tested.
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
  - [ ] Text behavior (unit tests).
  - [ ] Text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Panes follow the reading direction.
