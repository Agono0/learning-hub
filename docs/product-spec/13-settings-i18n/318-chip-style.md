# 13.318 Chip style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YTF-002, YTF-003, YTF-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YTF block: how small tag and filter chips look. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YTF-002 Remove action

- **Parent / sub-features:** Settings -> Interface -> Chips
- **What it does:** chips with a remove action have a text name.
- **Rules and edge cases:**
  1. The name says what is removed, tested.
  2. Targets meet the touch minimum, tested.
  3. Tests cover each, tested.
  4. Delete key removes when focused, tested.
  5. Undo is offered, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; filters and tags.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Remove action behavior (unit tests).
  - [ ] Remove action display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Remove sits on the reading end side.

### YTF-003 Selected cue

- **Parent / sub-features:** Settings -> Interface -> Chips
- **What it does:** selected chips are clear.
- **Rules and edge cases:**
  1. A mark shape shows state, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Contrast is kept, tested.
  5. Color is not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; filters and tags.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Selected cue behavior (unit tests).
  - [ ] Selected cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YTF-004 Wrapping

- **Parent / sub-features:** Settings -> Interface -> Chips
- **What it does:** chips wrap to new lines.
- **Rules and edge cases:**
  1. No chip is cut, tested.
  2. Order follows the reading direction, tested.
  3. Tests cover each, tested.
  4. Zoom keeps chips usable, tested.
  5. Long text truncates with a full-name tip, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; filters and tags.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wrapping behavior (unit tests).
  - [ ] Wrapping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order mirrors.
