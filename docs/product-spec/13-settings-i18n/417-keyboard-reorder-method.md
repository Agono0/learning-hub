# 13.417 Keyboard reorder method (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QYF-002, QYF-003, QYF-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QYF block: how items are moved without dragging. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QYF-002 Spoken position

- **Parent / sub-features:** Settings -> Accessibility -> Reordering
- **What it does:** position is spoken after a move.
- **Rules and edge cases:**
  1. Position and total are said, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken position behavior (unit tests).
  - [ ] Spoken position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### QYF-003 Direction

- **Parent / sub-features:** Settings -> Accessibility -> Reordering
- **What it does:** move arrows follow the list direction.
- **Rules and edge cases:**
  1. Up and down for vertical lists, tested.
  2. Start and end for horizontal lists, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Horizontal moves mirror.

### QYF-004 Undo

- **Parent / sub-features:** Settings -> Accessibility -> Reordering
- **What it does:** a move can be undone.
- **Rules and edge cases:**
  1. Undo is one action, tested.
  2. Tests cover each, tested.
  3. Position is restored, tested.
  4. Focus is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Undo behavior (unit tests).
  - [ ] Undo display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
