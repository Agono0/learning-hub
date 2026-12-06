# 13.288 Row actions menu style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VZD-001, VZD-002, VZD-003, VZD-004, VZD-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VZD block: how per-row actions show in lists. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VZD-001 Action style

- **Parent / sub-features:** Settings -> Interface -> Row actions
- **What it does:** row actions show as icons, a menu button or on hover.
- **Rules and edge cases:**
  1. Menu button is the default on touch, tested.
  2. Hover icons are the default on desktop, tested.
  3. The choice persists per device, tested.
  4. A preview list shows each, tested.
  5. Every action is reachable by keyboard, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Action style behavior (unit tests).
  - [ ] Action style display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Actions sit at the reading-end side.

### VZD-002 Swipe actions

- **Parent / sub-features:** Settings -> Interface -> Row actions
- **What it does:** touch lists can offer swipe actions.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. Every swipe action has a menu alternative, tested.
  3. Swipe direction follows the reading direction, tested.
  4. Tests cover each, tested.
  5. Undo is offered for destructive swipes, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** VZD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Swipe actions behavior (unit tests).
  - [ ] Swipe actions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Swipe directions mirror in RTL.

### VZD-003 Menu content

- **Parent / sub-features:** Settings -> Interface -> Row actions
- **What it does:** menus list actions in a fixed order.
- **Rules and edge cases:**
  1. Destructive actions sit last, tested.
  2. Names are verbs, tested.
  3. Disabled actions say why on focus, tested.
  4. Tests list each menu, tested.
  5. Menus close with Escape, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** VZD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Menu content behavior (unit tests).
  - [ ] Menu content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels localize.

### VZD-004 Bulk actions

- **Parent / sub-features:** Settings -> Interface -> Row actions
- **What it does:** selecting rows shows bulk actions.
- **Rules and edge cases:**
  1. Selection mode has a clear exit, tested.
  2. Counts are text, tested.
  3. Bulk destructive actions ask first, tested.
  4. Tests cover each, tested.
  5. Keyboard selection works, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** VZD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Bulk actions behavior (unit tests).
  - [ ] Bulk actions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### VZD-005 Row actions reset

- **Parent / sub-features:** Settings -> Interface -> Row actions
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
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** VZD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Row actions reset behavior (unit tests).
  - [ ] Row actions reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
