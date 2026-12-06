# 13.565 Mute duration default (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HXQ-002, HXQ-003, HXQ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HXQ block: how long a mute lasts by default. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HXQ-002 Visibility

- **Parent / sub-features:** Settings -> Notifications -> Mute duration default
- **What it does:** muted state is always visible.
- **Rules and edge cases:**
  1. The muted state display applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; muting.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Visibility behavior (unit tests).
  - [ ] Visibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HXQ-003 Ending

- **Parent / sub-features:** Settings -> Notifications -> Mute duration default
- **What it does:** muting ends with a plain notice.
- **Rules and edge cases:**
  1. The notice can be turned off, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; muting.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Ending behavior (unit tests).
  - [ ] Ending display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HXQ-004 Time zones

- **Parent / sub-features:** Settings -> Notifications -> Mute duration default
- **What it does:** durations follow local time.
- **Rules and edge cases:**
  1. Zone changes are handled, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; muting.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Time zones behavior (unit tests).
  - [ ] Time zones display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
