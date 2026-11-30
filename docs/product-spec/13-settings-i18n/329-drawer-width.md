# 13.329 Drawer width (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: NCZ-001+.

This file details the NCZ block: how wide side panels are. Every entry follows the entry template.

### NCZ-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Drawers
- **What it does:** drawers are narrow, medium or wide.
- **Rules and edge cases:**
  1. Medium is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NCZ-002 Open side

- **Parent / sub-features:** Settings -> Interface -> Drawers
- **What it does:** drawers open from the reading start side.
- **Rules and edge cases:**
  1. Side follows the reading direction, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Small screens use full width, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** NCZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Open side behavior (unit tests).
  - [ ] Open side display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side mirrors.

### NCZ-003 Drawer focus

- **Parent / sub-features:** Settings -> Interface -> Drawers
- **What it does:** focus stays inside an open drawer.
- **Rules and edge cases:**
  1. Focus moves in on open, tested.
  2. Escape closes and returns focus, tested.
  3. Tab wraps inside, tested.
  4. Screen readers hear the title, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** NCZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Drawer focus behavior (unit tests).
  - [ ] Drawer focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### NCZ-004 Content behind

- **Parent / sub-features:** Settings -> Interface -> Drawers
- **What it does:** the page behind is dimmed or pushed.
- **Rules and edge cases:**
  1. Dim is the default [unverified], tested.
  2. Pushed layout is a choice, tested.
  3. Tests cover each, tested.
  4. Scroll behind is locked while open, tested.
  5. Zoom keeps the drawer usable, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** NCZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Content behind behavior (unit tests).
  - [ ] Content behind display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Push side follows the reading direction.

### NCZ-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Drawers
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
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** NCZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
