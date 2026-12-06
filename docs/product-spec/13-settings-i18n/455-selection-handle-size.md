# 13.455 Selection handle size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RLC-002, RLC-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RLC block: how large selection handles are on touch screens. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RLC-002 Touch targets

- **Parent / sub-features:** Settings -> Accessibility -> Selection handles
- **What it does:** handles meet the minimum target size.
- **Rules and edge cases:**
  1. Large sizes grow the target, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Touch targets behavior (unit tests).
  - [ ] Touch targets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handles follow the selection direction.

### RLC-003 Text overlap

- **Parent / sub-features:** Settings -> Accessibility -> Selection handles
- **What it does:** handles never hide the selected text.
- **Rules and edge cases:**
  1. Position adjusts near edges, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Text overlap behavior (unit tests).
  - [ ] Text overlap display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handles follow the selection direction.
