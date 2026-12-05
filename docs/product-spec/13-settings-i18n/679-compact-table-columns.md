# 13.679 Compact table columns (detailed entries)

Header: repo checked at commit f0c77b6. Template: `../00-entry-template.md`. Entry ids: WIX-001+.

This file details the WIX block: which columns hide on small screens. Every entry follows the entry template.

### WIX-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Compact table columns
- **What it does:** fewest, standard or all with scrolling.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; tables.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### WIX-002 Access

- **Parent / sub-features:** Settings -> Reading -> Compact table columns
- **What it does:** hidden columns stay reachable.
- **Rules and edge cases:**
  1. A details view shows them, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; tables.
- **Dependencies:** WIX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Access behavior (unit tests).
  - [ ] Access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns run in reading order.

### WIX-003 Scrolling

- **Parent / sub-features:** Settings -> Reading -> Compact table columns
- **What it does:** horizontal scrolling keeps the first column.
- **Rules and edge cases:**
  1. Layouts are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; tables.
- **Dependencies:** WIX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scrolling behavior (unit tests).
  - [ ] Scrolling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns run in reading order.

### WIX-004 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Compact table columns
- **What it does:** column order is logical.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; tables.
- **Dependencies:** WIX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns run in reading order.

### WIX-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Compact table columns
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
- **Repo placement:** Settings -> Reading; tables.
- **Dependencies:** WIX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
