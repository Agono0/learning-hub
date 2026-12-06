# 13.277 Sidebar item order (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FJN-001, FJN-002, FJN-003, FJN-004, FJN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FJN block: the order and visibility of sidebar items. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FJN-001 Reorder items

- **Parent / sub-features:** Settings -> Interface -> Sidebar
- **What it does:** the learner reorders sidebar items.
- **Rules and edge cases:**
  1. Reorder is by buttons and by drag, tested.
  2. Settings and Help stay last, tested.
  3. The order persists per device, tested.
  4. A preview shows the result, tested.
  5. Reset restores the default order, tested.
- **Data:** Per-device order.
- **API and events:** Local persistence; no network calls.
- **UI:** Reorder list.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Reorder items behavior (unit tests).
  - [ ] Reorder items display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The list mirrors in RTL.

### FJN-002 Hide items

- **Parent / sub-features:** Settings -> Interface -> Sidebar
- **What it does:** some items can be hidden.
- **Rules and edge cases:**
  1. Core items cannot be hidden, tested.
  2. Hidden items stay in a menu, tested.
  3. Hiding persists per device, tested.
  4. Tests cover each, tested.
  5. A notice lists hidden items, tested.
- **Data:** Per-device list.
- **API and events:** Local persistence; no network calls.
- **UI:** Checklist.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** FJN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Hide items behavior (unit tests).
  - [ ] Hide items display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FJN-003 Sidebar width

- **Parent / sub-features:** Settings -> Interface -> Sidebar
- **What it does:** width is narrow, standard or wide.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Narrow shows icons only with names on focus, tested.
  3. The choice persists per device, tested.
  4. Tests cover small screens, tested.
  5. Resizing snaps to the nearest choice, tested.
- **Data:** Per-device width.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** FJN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Sidebar width behavior (unit tests).
  - [ ] Sidebar width display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The bar sits on the reading-start side.

### FJN-004 Sidebar collapse

- **Parent / sub-features:** Settings -> Interface -> Sidebar
- **What it does:** the sidebar collapses by choice.
- **Rules and edge cases:**
  1. A shortcut toggles it, tested.
  2. The state persists per device, tested.
  3. Focus is never lost on collapse, tested.
  4. Tests cover keyboard use, tested.
  5. Screen readers hear the state, tested.
- **Data:** Per-device state.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** FJN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Sidebar collapse behavior (unit tests).
  - [ ] Sidebar collapse display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shortcut labels localize.

### FJN-005 Sidebar reset

- **Parent / sub-features:** Settings -> Interface -> Sidebar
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
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** FJN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Sidebar reset behavior (unit tests).
  - [ ] Sidebar reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
