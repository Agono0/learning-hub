# 13.594 Submenu open delay (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FXQ-002, FXQ-003, FXQ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FXQ block: how long before a submenu opens on hover. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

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
- **Dependencies:** , the Settings interface options.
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
- **Dependencies:** , the Settings interface options.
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
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Submenus open toward the reading direction.
