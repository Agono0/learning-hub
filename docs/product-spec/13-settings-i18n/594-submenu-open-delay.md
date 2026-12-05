# 13.594 Submenu open delay (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Entry ids: FXQ-001+.

This file details the FXQ block: how long before a submenu opens on hover. Every entry follows the entry template.

### FXQ-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Submenu open delay
- **What it does:** none, short or long.
- **Rules and edge cases:**
  1. Short is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### FXQ-002 Control

- **Parent / sub-features:** Settings -> Accessibility -> Submenu open delay
- **What it does:** focus and click open at once.
- **Rules and edge cases:**
  1. Delay applies to hover only, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** FXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Submenus open toward the reading direction.

### FXQ-003 Diagonal moves

- **Parent / sub-features:** Settings -> Accessibility -> Submenu open delay
- **What it does:** moving toward a submenu keeps it open.
- **Rules and edge cases:**
  1. Tolerance is tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** FXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Diagonal moves behavior (unit tests).
  - [ ] Diagonal moves display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Submenus open toward the reading direction.

### FXQ-004 Motion

- **Parent / sub-features:** Settings -> Accessibility -> Submenu open delay
- **What it does:** no animation is required.
- **Rules and edge cases:**
  1. Reduced motion shows it at once, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** FXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Submenus open toward the reading direction.

### FXQ-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Submenu open delay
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
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** FXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
