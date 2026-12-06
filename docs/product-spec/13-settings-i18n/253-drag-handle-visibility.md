# 13.253 Drag handle visibility (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BGN-001, BGN-002, BGN-003, BGN-004, BGN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BGN block: when drag handles show on reorderable items. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BGN-001 Handle modes

- **Parent / sub-features:** Settings -> Accessibility -> Drag handles
- **What it does:** handles show always, on hover or only in a reorder mode.
- **Rules and edge cases:**
  1. Always is the default on touch, tested.
  2. On hover is the default on desktop, tested.
  3. Reorder mode is a toolbar button, tested.
  4. The choice persists per device, tested.
  5. A preview list shows each, tested.
- **Data:** Per-device mode.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; lists and boards.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Handle modes behavior (unit tests).
  - [ ] Handle modes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handles sit on the reading-start side.

### BGN-002 Reorder without drag

- **Parent / sub-features:** Settings -> Accessibility -> Drag handles
- **What it does:** every drag has a button alternative.
- **Rules and edge cases:**
  1. Move up and move down buttons exist, tested.
  2. Keyboard shortcuts move items, tested.
  3. Screen readers hear the new position, tested.
  4. The result is the same as drag, tested.
  5. Tests cover each path, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Buttons.
- **Repo placement:** Settings -> Accessibility; lists and boards.
- **Dependencies:** BGN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Reorder without drag behavior (unit tests).
  - [ ] Reorder without drag display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons mirror in RTL.

### BGN-003 Handle size

- **Parent / sub-features:** Settings -> Accessibility -> Drag handles
- **What it does:** handles meet touch target minimums.
- **Rules and edge cases:**
  1. The minimum target is forty-four points; the value is a proposal [unverified], tested.
  2. Large mode adds more space, tested.
  3. Handles keep their contrast, tested.
  4. The choice persists per device, tested.
  5. Tests cover sizes, tested.
- **Data:** Per-device size.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Accessibility; lists and boards.
- **Dependencies:** BGN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Handle size behavior (unit tests).
  - [ ] Handle size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BGN-004 Reorder feedback

- **Parent / sub-features:** Settings -> Accessibility -> Drag handles
- **What it does:** a move shows a clear drop position.
- **Rules and edge cases:**
  1. A line marks the drop place, tested.
  2. Reduced motion removes animation, tested.
  3. Escape cancels the move, tested.
  4. Cancel returns the item, tested.
  5. Tests cover cancel, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; lists and boards.
- **Dependencies:** BGN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Reorder feedback behavior (unit tests).
  - [ ] Reorder feedback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The line follows the list direction.

### BGN-005 Handle settings reset

- **Parent / sub-features:** Settings -> Accessibility -> Drag handles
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
- **Repo placement:** Settings -> Accessibility; lists and boards.
- **Dependencies:** BGN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Handle settings reset behavior (unit tests).
  - [ ] Handle settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
