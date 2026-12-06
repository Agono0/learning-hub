# 13.692 Screen edge back gesture (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: POV-002, POV-003, POV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the POV block: whether a swipe from the edge goes back. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### POV-002 Conflict

- **Parent / sub-features:** Settings -> Accessibility -> Screen edge back gesture
- **What it does:** the gesture does not clash with the system.
- **Rules and edge cases:**
  1. The system gesture wins, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; gestures.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Conflict behavior (unit tests).
  - [ ] Conflict display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Edge is the reading start side.

### POV-003 Errors

- **Parent / sub-features:** Settings -> Accessibility -> Screen edge back gesture
- **What it does:** a button back is always available.
- **Rules and edge cases:**
  1. A labelled button exists, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; gestures.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Errors behavior (unit tests).
  - [ ] Errors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Edge is the reading start side.

### POV-004 Mirroring

- **Parent / sub-features:** Settings -> Accessibility -> Screen edge back gesture
- **What it does:** the edge follows the reading direction.
- **Rules and edge cases:**
  1. Mirroring is tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; gestures.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mirroring behavior (unit tests).
  - [ ] Mirroring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Edge is the reading start side.
