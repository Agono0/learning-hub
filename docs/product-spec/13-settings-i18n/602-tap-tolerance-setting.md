# 13.602 Tap tolerance setting (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PHZ-002, PHZ-003, PHZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PHZ block: how far a finger may move and still count as a tap. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PHZ-002 Tremor

- **Parent / sub-features:** Settings -> Accessibility -> Tap tolerance setting
- **What it does:** a larger value helps some users.
- **Rules and edge cases:**
  1. The note is plain text, tested.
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
  - [ ] Tremor behavior (unit tests).
  - [ ] Tremor display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PHZ-003 Scrolling

- **Parent / sub-features:** Settings -> Accessibility -> Tap tolerance setting
- **What it does:** scrolling still starts as expected.
- **Rules and edge cases:**
  1. Tests cover each, tested.
  2. Reset restores the default, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Scrolling behavior (unit tests).
  - [ ] Scrolling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PHZ-004 Preview

- **Parent / sub-features:** Settings -> Accessibility -> Tap tolerance setting
- **What it does:** a test area lets users try the value.
- **Rules and edge cases:**
  1. The test area logs nothing, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Preview behavior (unit tests).
  - [ ] Preview display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
