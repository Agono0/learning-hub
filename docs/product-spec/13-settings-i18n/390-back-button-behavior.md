# 13.390 Back button behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GMP-002, GMP-003, GMP-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GMP block: what the back button closes first. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GMP-002 Layers

- **Parent / sub-features:** Settings -> Interface -> Back
- **What it does:** menus and dialogs close before pages change.
- **Rules and edge cases:**
  1. Order is stated in text, tested.
  2. Tests cover each, tested.
  3. Focus returns to the opener, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Layers behavior (unit tests).
  - [ ] Layers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GMP-003 Exams

- **Parent / sub-features:** Settings -> Interface -> Back
- **What it does:** exams keep their own back rules.
- **Rules and edge cases:**
  1. Back never leaves an exam silently, tested.
  2. Navigation follows ARE-025, tested.
  3. Tests cover each, tested.
  4. Autosave applies (ARE-023), tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Exams behavior (unit tests).
  - [ ] Exams display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GMP-004 Gestures

- **Parent / sub-features:** Settings -> Interface -> Back
- **What it does:** edge gestures follow the same choice.
- **Rules and edge cases:**
  1. Gesture side follows the reading direction, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. System gestures win, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Gestures behavior (unit tests).
  - [ ] Gestures display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Gesture side mirrors.
