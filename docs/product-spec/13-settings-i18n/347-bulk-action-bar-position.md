# 13.347 Bulk action bar position (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KNV-002, KNV-003, KNV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KNV block: where actions for selected rows appear. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KNV-002 Bar content

- **Parent / sub-features:** Settings -> Interface -> Bulk actions
- **What it does:** the bar shows only actions that fit the selection.
- **Rules and edge cases:**
  1. Unavailable actions are hidden or explained, tested.
  2. Labels are text, tested.
  3. Tests cover each, tested.
  4. The count shows, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Bar content behavior (unit tests).
  - [ ] Bar content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels localize.

### KNV-003 Destructive actions

- **Parent / sub-features:** Settings -> Interface -> Bulk actions
- **What it does:** destructive actions ask first.
- **Rules and edge cases:**
  1. Confirmation follows the confirmation setting, tested.
  2. Undo is offered, tested.
  3. Tests cover each, tested.
  4. The action names the count, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Destructive actions behavior (unit tests).
  - [ ] Destructive actions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### KNV-004 Keyboard use

- **Parent / sub-features:** Settings -> Interface -> Bulk actions
- **What it does:** this works by keyboard.
- **Rules and edge cases:**
  1. Enter or Space acts, tested.
  2. Focus ring is visible, tested.
  3. Screen readers hear the label and state, tested.
  4. Tests cover each key, tested.
  5. Escape clears the selection, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard use behavior (unit tests).
  - [ ] Keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.
