# 13.311 List pagination controls (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QJL-002, QJL-003, QJL-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QJL block: how long lists split into pages. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QJL-002 Page size

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** the learner picks how many rows per page.
- **Rules and edge cases:**
  1. Choices are ten, twenty-five or fifty [unverified], tested.
  2. The choice persists per device, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Changing size keeps the position, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Page size behavior (unit tests).
  - [ ] Page size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### QJL-003 Pagination keyboard use

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** controls work by keyboard.
- **Rules and edge cases:**
  1. Tab reaches each control, tested.
  2. Enter opens a page, tested.
  3. Current page is spoken, tested.
  4. Focus ring is visible, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Pagination keyboard use behavior (unit tests).
  - [ ] Pagination keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow icons mirror.

### QJL-004 Load more

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** load more keeps focus.
- **Rules and edge cases:**
  1. New rows are announced as a count, tested.
  2. Focus moves to the first new row, tested.
  3. Tests cover each, tested.
  4. Errors are plain text, tested.
  5. Position survives reload, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Load more behavior (unit tests).
  - [ ] Load more display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
