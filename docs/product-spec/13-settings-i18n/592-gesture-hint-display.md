# 13.592 Gesture hint display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CVN-002, CVN-003, CVN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CVN block: whether gestures show a short hint. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CVN-002 Alternatives

- **Parent / sub-features:** Settings -> Help -> Gesture hint display
- **What it does:** every gesture has a plain route.
- **Rules and edge cases:**
  1. Menu route exists, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; hints.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Alternatives behavior (unit tests).
  - [ ] Alternatives display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint arrows follow the reading direction.

### CVN-003 Quiet

- **Parent / sub-features:** Settings -> Help -> Gesture hint display
- **What it does:** hints never block content.
- **Rules and edge cases:**
  1. Hints are dismissible, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; hints.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Quiet behavior (unit tests).
  - [ ] Quiet display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint arrows follow the reading direction.

### CVN-004 Memory

- **Parent / sub-features:** Settings -> Help -> Gesture hint display
- **What it does:** used gestures are remembered per device.
- **Rules and edge cases:**
  1. Reset restores the hints, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; hints.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint arrows follow the reading direction.
