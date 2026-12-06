# 13.420 Landmark navigation shortcuts (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TCJ-002, TCJ-003, TCJ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TCJ block: how learners jump between page regions. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TCJ-002 Region names

- **Parent / sub-features:** Settings -> Accessibility -> Landmarks
- **What it does:** regions have plain names.
- **Rules and edge cases:**
  1. Names localize, tested.
  2. Names are unique on a page, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Region names behavior (unit tests).
  - [ ] Region names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### TCJ-003 Shortcut text

- **Parent / sub-features:** Settings -> Accessibility -> Landmarks
- **What it does:** keys are named in words.
- **Rules and edge cases:**
  1. Keys follow the platform [unverified], tested.
  2. The list is text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Shortcut text behavior (unit tests).
  - [ ] Shortcut text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### TCJ-004 Skip links

- **Parent / sub-features:** Settings -> Accessibility -> Landmarks
- **What it does:** skip links agree with the shortcuts.
- **Rules and edge cases:**
  1. The first stop is a skip link, tested.
  2. It is visible on focus, tested.
  3. Tests cover each, tested.
  4. Order is stated, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Skip links behavior (unit tests).
  - [ ] Skip links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Link side follows the reading direction.
