# 13.327 Segmented control style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LVX-002, LVX-003, LVX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LVX block: how joined choice buttons look. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LVX-002 Selected cue

- **Parent / sub-features:** Settings -> Interface -> Segmented controls
- **What it does:** the selected segment is clear.
- **Rules and edge cases:**
  1. A mark shape shows state, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Contrast is kept, tested.
  5. Color is not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Selected cue behavior (unit tests).
  - [ ] Selected cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LVX-003 Segment keyboard use

- **Parent / sub-features:** Settings -> Interface -> Segmented controls
- **What it does:** segments work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys move and select, tested.
  2. Tab enters and leaves, tested.
  3. Focus ring is visible, tested.
  4. Tests cover each key, tested.
  5. Group has a spoken name, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Segment keyboard use behavior (unit tests).
  - [ ] Segment keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### LVX-004 Narrow screens

- **Parent / sub-features:** Settings -> Interface -> Segmented controls
- **What it does:** segments fall back to a list.
- **Rules and edge cases:**
  1. The fallback keeps every choice, tested.
  2. Order is kept, tested.
  3. Tests cover each, tested.
  4. Labels never truncate, tested.
  5. Zoom keeps it usable, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Narrow screens behavior (unit tests).
  - [ ] Narrow screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.
