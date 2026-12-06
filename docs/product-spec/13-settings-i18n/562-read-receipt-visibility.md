# 13.562 Read receipt visibility (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CSL-002, CSL-003, CSL-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CSL block: whether others can see that you read something. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CSL-002 Choice

- **Parent / sub-features:** Settings -> Privacy -> Read receipt visibility
- **What it does:** receipts are opt in.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Choice behavior (unit tests).
  - [ ] Choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CSL-003 Reciprocity

- **Parent / sub-features:** Settings -> Privacy -> Read receipt visibility
- **What it does:** the rule is stated plainly.
- **Rules and edge cases:**
  1. No hidden exceptions, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Reciprocity behavior (unit tests).
  - [ ] Reciprocity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CSL-004 Change

- **Parent / sub-features:** Settings -> Privacy -> Read receipt visibility
- **What it does:** changes apply to new items only.
- **Rules and edge cases:**
  1. Past receipts are unchanged, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Change behavior (unit tests).
  - [ ] Change display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
