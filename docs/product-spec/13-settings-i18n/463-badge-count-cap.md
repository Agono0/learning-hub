# 13.463 Badge count cap (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: BDS-001+.

This file details the BDS block: where a badge number stops growing. Every entry follows the entry template.

### BDS-001 Style choices

- **Parent / sub-features:** Settings -> Notifications -> Badge count cap
- **What it does:** badges cap at 9, 99 or show the full number.
- **Rules and edge cases:**
  1. 99 is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Notifications; badges.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BDS-002 Digits

- **Parent / sub-features:** Settings -> Notifications -> Badge count cap
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets are tested, tested.
  2. Plus sign is localized, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; badges.
- **Dependencies:** BDS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Plus sign placement follows the direction.

### BDS-003 Screen readers

- **Parent / sub-features:** Settings -> Notifications -> Badge count cap
- **What it does:** the full count is read.
- **Rules and edge cases:**
  1. The cap is visual only, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; badges.
- **Dependencies:** BDS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Plus sign placement follows the direction.

### BDS-004 Width

- **Parent / sub-features:** Settings -> Notifications -> Badge count cap
- **What it does:** wide numbers never clip.
- **Rules and edge cases:**
  1. Badges grow or truncate cleanly, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; badges.
- **Dependencies:** BDS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Width behavior (unit tests).
  - [ ] Width display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Plus sign placement follows the direction.

### BDS-005 Reset

- **Parent / sub-features:** Settings -> Notifications -> Badge count cap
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
- **Repo placement:** Settings -> Notifications; badges.
- **Dependencies:** BDS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
