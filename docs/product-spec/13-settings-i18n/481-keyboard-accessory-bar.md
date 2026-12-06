# 13.481 Keyboard accessory bar (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CDP-002, CDP-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CDP block: whether a helper bar shows above the keyboard. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CDP-002 Contents

- **Parent / sub-features:** Settings -> Accessibility -> Keyboard accessory bar
- **What it does:** the bar holds undo, redo and dismiss.
- **Rules and edge cases:**
  1. Items are labelled, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Contents behavior (unit tests).
  - [ ] Contents display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Items follow the reading direction.

### CDP-003 Space

- **Parent / sub-features:** Settings -> Accessibility -> Keyboard accessory bar
- **What it does:** the bar never hides the field.
- **Rules and edge cases:**
  1. The field scrolls into view, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Space behavior (unit tests).
  - [ ] Space display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Items follow the reading direction.
