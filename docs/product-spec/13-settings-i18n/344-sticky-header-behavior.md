# 13.344 Sticky header behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GKR-002, GKR-003, GKR-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GKR block: whether headers stay in view while scrolling. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GKR-002 Header keyboard use

- **Parent / sub-features:** Settings -> Interface -> Headers
- **What it does:** headers stay reachable by keyboard.
- **Rules and edge cases:**
  1. Focus never lands under a hidden header, tested.
  2. Skip link is available, tested.
  3. Tests cover each, tested.
  4. Focus ring is visible, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Header keyboard use behavior (unit tests).
  - [ ] Header keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### GKR-003 Return to top

- **Parent / sub-features:** Settings -> Interface -> Headers
- **What it does:** the way back to the top is clear.
- **Rules and edge cases:**
  1. A text button is available, tested.
  2. Scrolling up shows the header, tested.
  3. Tests cover each, tested.
  4. The button has a text name, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Return to top behavior (unit tests).
  - [ ] Return to top display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GKR-004 Motion

- **Parent / sub-features:** Settings -> Interface -> Headers
- **What it does:** hiding follows the motion setting.
- **Rules and edge cases:**
  1. Reduced motion removes the slide, tested.
  2. The state still changes, tested.
  3. Tests cover each, tested.
  4. No flashing, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
