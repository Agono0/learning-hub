# 13.537 Grid column count (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Entry ids: KYS-001+.

This file details the KYS block: how many columns a grid shows. Every entry follows the entry template.

### KYS-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Grid column count
- **What it does:** automatic, two, three or four.
- **Rules and edge cases:**
  1. Automatic is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; grids.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KYS-002 Small screens

- **Parent / sub-features:** Settings -> Appearance -> Grid column count
- **What it does:** columns drop on narrow screens.
- **Rules and edge cases:**
  1. A minimum width holds, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; grids.
- **Dependencies:** KYS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Small screens behavior (unit tests).
  - [ ] Small screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.

### KYS-003 Large text

- **Parent / sub-features:** Settings -> Appearance -> Grid column count
- **What it does:** text size can reduce columns.
- **Rules and edge cases:**
  1. No clipped text, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; grids.
- **Dependencies:** KYS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Large text behavior (unit tests).
  - [ ] Large text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.

### KYS-004 Order

- **Parent / sub-features:** Settings -> Appearance -> Grid column count
- **What it does:** reading order stays stable.
- **Rules and edge cases:**
  1. Order follows the grid reading order setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; grids.
- **Dependencies:** KYS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Order behavior (unit tests).
  - [ ] Order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.

### KYS-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Grid column count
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
- **Repo placement:** Settings -> Appearance; grids.
- **Dependencies:** KYS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
