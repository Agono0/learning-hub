# 13.413 Notification grouping style (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: KSY-001+.

This file details the KSY block: how several alerts are grouped. Every entry follows the entry template.

### KSY-001 Style choices

- **Parent / sub-features:** Settings -> Notifications -> Grouping
- **What it does:** alerts group by type, by exam or stay separate.
- **Rules and edge cases:**
  1. By type is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Notifications; display.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KSY-002 Summary text

- **Parent / sub-features:** Settings -> Notifications -> Grouping
- **What it does:** a group has a plain summary.
- **Rules and edge cases:**
  1. Count is text, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; display.
- **Dependencies:** KSY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Summary text behavior (unit tests).
  - [ ] Summary text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### KSY-003 Expand

- **Parent / sub-features:** Settings -> Notifications -> Grouping
- **What it does:** a group expands by keyboard.
- **Rules and edge cases:**
  1. Enter or Space expands, tested.
  2. Items keep their time, tested.
  3. Tests cover each, tested.
  4. Focus ring is visible, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; display.
- **Dependencies:** KSY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Expand behavior (unit tests).
  - [ ] Expand display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Expand icon mirrors.

### KSY-004 Quiet hours

- **Parent / sub-features:** Settings -> Notifications -> Grouping
- **What it does:** grouping respects quiet hours.
- **Rules and edge cases:**
  1. Quiet items wait in the group, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; display.
- **Dependencies:** KSY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Quiet hours behavior (unit tests).
  - [ ] Quiet hours display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KSY-005 Reset

- **Parent / sub-features:** Settings -> Notifications -> Grouping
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
- **Repo placement:** Settings -> Notifications; display.
- **Dependencies:** KSY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
