# 13.460 Input field height (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XTP-002, XTP-003, XTP-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the XTP block: how tall text fields are. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XTP-002 Touch targets

- **Parent / sub-features:** Settings -> Accessibility -> Input field height
- **What it does:** tall fields meet the minimum target.
- **Rules and edge cases:**
  1. Compact never goes below the minimum, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Touch targets behavior (unit tests).
  - [ ] Touch targets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XTP-003 Text size

- **Parent / sub-features:** Settings -> Accessibility -> Input field height
- **What it does:** large text grows the field.
- **Rules and edge cases:**
  1. No clipped text, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Text size behavior (unit tests).
  - [ ] Text size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XTP-004 Forms

- **Parent / sub-features:** Settings -> Accessibility -> Input field height
- **What it does:** forms keep alignment.
- **Rules and edge cases:**
  1. Labels stay aligned, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Forms behavior (unit tests).
  - [ ] Forms display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
