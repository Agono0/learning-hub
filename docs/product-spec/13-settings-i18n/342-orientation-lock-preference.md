# 13.342 Orientation lock preference (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DHP-002, DHP-003, DHP-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DHP block: whether the screen turns with the device. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DHP-002 Per-surface lock

- **Parent / sub-features:** Settings -> Interface -> Orientation
- **What it does:** reading and exams can differ.
- **Rules and edge cases:**
  1. Choices can be per surface, tested.
  2. The default follows the device, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Per-surface lock behavior (unit tests).
  - [ ] Per-surface lock display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DHP-003 Layout after turn

- **Parent / sub-features:** Settings -> Interface -> Orientation
- **What it does:** content keeps its place after turning.
- **Rules and edge cases:**
  1. Scroll position is kept, tested.
  2. Focus is kept, tested.
  3. Tests cover each, tested.
  4. Text size is kept, tested.
  5. Forms keep typed text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Layout after turn behavior (unit tests).
  - [ ] Layout after turn display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DHP-004 System lock

- **Parent / sub-features:** Settings -> Interface -> Orientation
- **What it does:** the system lock wins.
- **Rules and edge cases:**
  1. The app never fights it, tested.
  2. Help text says so, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. No data is lost, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] System lock behavior (unit tests).
  - [ ] System lock display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
