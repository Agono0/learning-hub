# 13.376 Keyboard repeat delay (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PRZ-003, PRZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PRZ block: how fast held keys repeat in the app. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PRZ-003 Sticky keys

- **Parent / sub-features:** Settings -> Accessibility -> Key repeat
- **What it does:** sticky key use is respected.
- **Rules and edge cases:**
  1. Shortcuts work with sticky keys, tested.
  2. Help text points to the system, tested.
  3. Tests cover each, tested.
  4. No conflict with the system, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Sticky keys behavior (unit tests).
  - [ ] Sticky keys display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PRZ-004 Test field

- **Parent / sub-features:** Settings -> Accessibility -> Key repeat
- **What it does:** a test field shows the effect.
- **Rules and edge cases:**
  1. Typing in it changes nothing, tested.
  2. Digits in either set are read, tested.
  3. Tests cover each, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Test field behavior (unit tests).
  - [ ] Test field display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
