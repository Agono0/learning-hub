# 13.506 Reminder lead time default (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: KRS-001+.

This file details the KRS block: how early reminders arrive by default. Every entry follows the entry template.

### KRS-001 Style choices

- **Parent / sub-features:** Settings -> Notifications -> Reminder lead time default
- **What it does:** lead time is none, 10 minutes, 1 hour or 1 day.
- **Rules and edge cases:**
  1. 10 minutes is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Notifications; reminders.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KRS-002 Per item

- **Parent / sub-features:** Settings -> Notifications -> Reminder lead time default
- **What it does:** each item may override the default.
- **Rules and edge cases:**
  1. Overrides are visible, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; reminders.
- **Dependencies:** KRS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Per item behavior (unit tests).
  - [ ] Per item display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KRS-003 Time zones

- **Parent / sub-features:** Settings -> Notifications -> Reminder lead time default
- **What it does:** lead time follows local time.
- **Rules and edge cases:**
  1. Zone changes are handled, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; reminders.
- **Dependencies:** KRS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Time zones behavior (unit tests).
  - [ ] Time zones display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KRS-004 Wording

- **Parent / sub-features:** Settings -> Notifications -> Reminder lead time default
- **What it does:** reminders state the time plainly.
- **Rules and edge cases:**
  1. Digits follow the numeral setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; reminders.
- **Dependencies:** KRS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KRS-005 Reset

- **Parent / sub-features:** Settings -> Notifications -> Reminder lead time default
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
- **Repo placement:** Settings -> Notifications; reminders.
- **Dependencies:** KRS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
