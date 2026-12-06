# 13.343 Safe area edge padding (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FJQ-002, FJQ-003, FJQ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FJQ block: how much space is kept near screen edges. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FJQ-002 Notches

- **Parent / sub-features:** Settings -> Interface -> Screen edges
- **What it does:** notches and cutouts are respected.
- **Rules and edge cases:**
  1. Content never sits under a cutout, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Landscape is respected, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Notches behavior (unit tests).
  - [ ] Notches display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both sides follow the reading direction.

### FJQ-003 Edge swipes

- **Parent / sub-features:** Settings -> Interface -> Screen edges
- **What it does:** extra space reduces accidental edge swipes.
- **Rules and edge cases:**
  1. Extra is a choice, tested.
  2. Gestures keep working, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Edge swipes behavior (unit tests).
  - [ ] Edge swipes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FJQ-004 Large screens

- **Parent / sub-features:** Settings -> Interface -> Screen edges
- **What it does:** tablets and desktops keep readable margins.
- **Rules and edge cases:**
  1. Margins grow with the window, tested.
  2. Text lines stay readable, tested.
  3. Tests cover each, tested.
  4. Zoom keeps it usable, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Large screens behavior (unit tests).
  - [ ] Large screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
