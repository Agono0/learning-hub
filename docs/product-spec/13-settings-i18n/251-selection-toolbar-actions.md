# 13.251 Selection toolbar actions (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YCP-001, YCP-002, YCP-003, YCP-004, YCP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YCP block: the small bar of actions that shows over selected text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YCP-001 Toolbar on or off

- **Parent / sub-features:** Settings -> Reading -> Selection toolbar
- **What it does:** the selection toolbar shows on selection or only on request.
- **Rules and edge cases:**
  1. On selection is the default, tested.
  2. On request shows it by shortcut or menu, tested.
  3. The choice persists per device, tested.
  4. The bar never hides the selected text, tested.
  5. A preview shows each, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Toolbar on or off behavior (unit tests).
  - [ ] Toolbar on or off display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The bar sits above the selection in both directions.

### YCP-002 Toolbar actions list

- **Parent / sub-features:** Settings -> Reading -> Selection toolbar
- **What it does:** the learner picks which actions show.
- **Rules and edge cases:**
  1. Actions are copy, highlight, note and share where allowed, tested.
  2. Copy always shows, tested.
  3. The order is fixed, tested.
  4. Hidden actions stay in a menu, tested.
  5. Tests cover each action, tested.
- **Data:** Per-device list.
- **API and events:** Local persistence; no network calls.
- **UI:** Checklist.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YCP-001, the Settings reading options.
- **Acceptance:**
  - [ ] Toolbar actions list behavior (unit tests).
  - [ ] Toolbar actions list display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order mirrors in RTL.

### YCP-003 Toolbar keyboard use

- **Parent / sub-features:** Settings -> Reading -> Selection toolbar
- **What it does:** the bar is operable by keyboard.
- **Rules and edge cases:**
  1. A shortcut moves focus to it, tested.
  2. Arrow keys move between actions, tested.
  3. Escape returns focus to the text, tested.
  4. Focus order is stated, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Focus ring.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YCP-001, the Settings reading options.
- **Acceptance:**
  - [ ] Toolbar keyboard use behavior (unit tests).
  - [ ] Toolbar keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### YCP-004 Toolbar on touch

- **Parent / sub-features:** Settings -> Reading -> Selection toolbar
- **What it does:** touch devices use the system selection menu first.
- **Rules and edge cases:**
  1. The system menu is never replaced, tested.
  2. The app bar shows beside it only where space allows, tested.
  3. Handles stay usable, tested.
  4. Tests cover small screens, tested.
  5. No action needs a long press only, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YCP-001, the Settings reading options.
- **Acceptance:**
  - [ ] Toolbar on touch behavior (unit tests).
  - [ ] Toolbar on touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YCP-005 Selection toolbar reset

- **Parent / sub-features:** Settings -> Reading -> Selection toolbar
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
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YCP-001, the Settings reading options.
- **Acceptance:**
  - [ ] Selection toolbar reset behavior (unit tests).
  - [ ] Selection toolbar reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
