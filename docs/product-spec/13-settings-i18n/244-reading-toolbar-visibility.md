# 13.244 Reading toolbar visibility (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QDV-001, QDV-002, QDV-003, QDV-004, QDV-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QDV block: when the reading toolbar shows or hides. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QDV-001 Toolbar modes

- **Parent / sub-features:** Settings -> Reading -> Toolbar
- **What it does:** the toolbar is always shown, auto-hidden or hidden until asked.
- **Rules and edge cases:**
  1. Always shown is the default, tested.
  2. Auto-hide hides while scrolling down, tested.
  3. It returns on scroll up or tap, tested.
  4. The choice persists per device, tested.
  5. A preview shows each, tested.
- **Data:** Per-device mode.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Toolbar modes behavior (unit tests).
  - [ ] Toolbar modes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Toolbar order follows the reading direction.

### QDV-002 Toolbar content

- **Parent / sub-features:** Settings -> Reading -> Toolbar
- **What it does:** the learner picks which tools show.
- **Rules and edge cases:**
  1. A fixed list of tools can be switched on or off, tested.
  2. At least the exit control stays visible, tested.
  3. The order is fixed, tested.
  4. Hidden tools stay in a menu, tested.
  5. Tests cover each tool, tested.
- **Data:** Per-device list.
- **API and events:** Local persistence; no network calls.
- **UI:** Checklist.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** QDV-001, the Settings reading options.
- **Acceptance:**
  - [ ] Toolbar content behavior (unit tests).
  - [ ] Toolbar content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order mirrors in RTL.

### QDV-003 Toolbar position

- **Parent / sub-features:** Settings -> Reading -> Toolbar
- **What it does:** the toolbar sits at top or bottom.
- **Rules and edge cases:**
  1. Top is the default on desktop, tested.
  2. Bottom is the default on phones, tested.
  3. It never covers content permanently, tested.
  4. The choice persists per device, tested.
  5. Tests cover safe areas, tested.
- **Data:** Per-device position.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** QDV-001, the Settings reading options.
- **Acceptance:**
  - [ ] Toolbar position behavior (unit tests).
  - [ ] Toolbar position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QDV-004 Toolbar keyboard use

- **Parent / sub-features:** Settings -> Reading -> Toolbar
- **What it does:** the toolbar is reachable by keyboard.
- **Rules and edge cases:**
  1. A shortcut moves focus to it, tested.
  2. Arrow keys move between tools, tested.
  3. Escape returns focus to the text, tested.
  4. Hidden toolbars show on focus, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Focus ring.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** QDV-001, the Settings reading options.
- **Acceptance:**
  - [ ] Toolbar keyboard use behavior (unit tests).
  - [ ] Toolbar keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### QDV-005 Toolbar settings reset

- **Parent / sub-features:** Settings -> Reading -> Toolbar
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
- **Dependencies:** QDV-001, the Settings reading options.
- **Acceptance:**
  - [ ] Toolbar settings reset behavior (unit tests).
  - [ ] Toolbar settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
