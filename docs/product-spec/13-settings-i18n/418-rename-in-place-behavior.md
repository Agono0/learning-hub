# 13.418 Rename in place behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RZG-002, RZG-003, RZG-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RZG block: how renaming an item works. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RZG-002 Selection

- **Parent / sub-features:** Settings -> Interface -> Renaming
- **What it does:** the old name is selected for typing.
- **Rules and edge cases:**
  1. Select all is the default, tested.
  2. Tests cover each, tested.
  3. Cancel restores the name, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Selection behavior (unit tests).
  - [ ] Selection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RZG-003 Names

- **Parent / sub-features:** Settings -> Interface -> Renaming
- **What it does:** names are checked simply.
- **Rules and edge cases:**
  1. Empty names are refused with a plain message, tested.
  2. Length is limited and shown, tested.
  3. Tests cover each, tested.
  4. Arabic and Latin names are allowed, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RZG-004 Direction

- **Parent / sub-features:** Settings -> Interface -> Renaming
- **What it does:** names keep their own direction.
- **Rules and edge cases:**
  1. Direction is set from the text, tested.
  2. Caret placement is stable, tested.
  3. Tests cover each, tested.
  4. Copy keeps the order, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the text.
