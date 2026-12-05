# 13.514 Toolbar target spacing (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: VCD-001+.

This file details the VCD block: the space between toolbar buttons. Every entry follows the entry template.

### VCD-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Toolbar target spacing
- **What it does:** spacing is tight, standard or wide.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; toolbars.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### VCD-002 Touch

- **Parent / sub-features:** Settings -> Accessibility -> Toolbar target spacing
- **What it does:** spacing keeps targets apart.
- **Rules and edge cases:**
  1. The minimum target gap holds, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; toolbars.
- **Dependencies:** VCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Touch behavior (unit tests).
  - [ ] Touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### VCD-003 Overflow

- **Parent / sub-features:** Settings -> Accessibility -> Toolbar target spacing
- **What it does:** wide spacing triggers overflow sooner.
- **Rules and edge cases:**
  1. Overflow follows its own setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; toolbars.
- **Dependencies:** VCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Overflow behavior (unit tests).
  - [ ] Overflow display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### VCD-004 Labels

- **Parent / sub-features:** Settings -> Accessibility -> Toolbar target spacing
- **What it does:** labels never overlap.
- **Rules and edge cases:**
  1. Text labels wrap or truncate cleanly, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; toolbars.
- **Dependencies:** VCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Labels behavior (unit tests).
  - [ ] Labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### VCD-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Toolbar target spacing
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
- **Repo placement:** Settings -> Accessibility; toolbars.
- **Dependencies:** VCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
