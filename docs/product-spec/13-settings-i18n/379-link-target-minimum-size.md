# 13.379 Link target minimum size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SVD-002, SVD-003, SVD-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SVD block: how large links and small buttons are to tap. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SVD-002 Inline links

- **Parent / sub-features:** Settings -> Accessibility -> Link targets
- **What it does:** inline links gain padding, not font size.
- **Rules and edge cases:**
  1. Layout stays stable, tested.
  2. Spacing between links grows, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Inline links behavior (unit tests).
  - [ ] Inline links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SVD-003 Dense lists

- **Parent / sub-features:** Settings -> Accessibility -> Link targets
- **What it does:** dense lists keep target gaps.
- **Rules and edge cases:**
  1. Rows keep the minimum, tested.
  2. No overlap, tested.
  3. Tests cover each, tested.
  4. Zoom keeps it usable, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Dense lists behavior (unit tests).
  - [ ] Dense lists display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SVD-004 Pointer devices

- **Parent / sub-features:** Settings -> Accessibility -> Link targets
- **What it does:** pointer users can keep compact targets.
- **Rules and edge cases:**
  1. The choice is per input type, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Pointer devices behavior (unit tests).
  - [ ] Pointer devices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
