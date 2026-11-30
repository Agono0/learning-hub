# 13.417 Keyboard reorder method (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: QYF-001+.

This file details the QYF block: how items are moved without dragging. Every entry follows the entry template.

### QYF-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Reordering
- **What it does:** items move with keys, with buttons or with a move menu.
- **Rules and edge cases:**
  1. Move menu is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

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
- **Dependencies:** QYF-001, the Settings interface options.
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
- **Dependencies:** QYF-001, the Settings interface options.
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
- **Dependencies:** QYF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Undo behavior (unit tests).
  - [ ] Undo display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QYF-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Reordering
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Accessibility; lists.
- **Dependencies:** QYF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
