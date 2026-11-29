# 13.542 Menu item height (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Entry ids: QFY-001+.

This file details the QFY block: how tall menu rows are. Every entry follows the entry template.

### QFY-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Menu item height
- **What it does:** compact, standard or tall.
- **Rules and edge cases:**
  1. Standard is the default, tested.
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

### QFY-002 Touch

- **Parent / sub-features:** Settings -> Accessibility -> Menu item height
- **What it does:** tall rows meet the minimum target.
- **Rules and edge cases:**
  1. Compact never goes below the minimum, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** QFY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Touch behavior (unit tests).
  - [ ] Touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icons sit on the start side.

### QFY-003 Text size

- **Parent / sub-features:** Settings -> Accessibility -> Menu item height
- **What it does:** large text grows the rows.
- **Rules and edge cases:**
  1. No clipped labels, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** QFY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Text size behavior (unit tests).
  - [ ] Text size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icons sit on the start side.

### QFY-004 Consistency

- **Parent / sub-features:** Settings -> Accessibility -> Menu item height
- **What it does:** all menus share one height.
- **Rules and edge cases:**
  1. Context menus follow the same rule, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; menus.
- **Dependencies:** QFY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icons sit on the start side.

### QFY-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Menu item height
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
- **Dependencies:** QFY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
