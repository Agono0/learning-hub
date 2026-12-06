# 13.502 Double tap action (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FMN-002, FMN-003, FMN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FMN block: what a double tap does. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FMN-002 Alternatives

- **Parent / sub-features:** Settings -> Accessibility -> Double tap action
- **What it does:** every action has a non-gesture route.
- **Rules and edge cases:**
  1. Menus offer the same actions, tested.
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
  - [ ] Alternatives behavior (unit tests).
  - [ ] Alternatives display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FMN-003 Timing

- **Parent / sub-features:** Settings -> Accessibility -> Double tap action
- **What it does:** the double tap speed setting applies.
- **Rules and edge cases:**
  1. Speed stays separate, tested.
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
  - [ ] Timing behavior (unit tests).
  - [ ] Timing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FMN-004 Conflicts

- **Parent / sub-features:** Settings -> Accessibility -> Double tap action
- **What it does:** assistive gestures win.
- **Rules and edge cases:**
  1. Screen reader gestures are untouched, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; gestures.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Conflicts behavior (unit tests).
  - [ ] Conflicts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
