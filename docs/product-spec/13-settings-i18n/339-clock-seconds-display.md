# 13.339 Clock seconds display (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: ZDJ-001+.

This file details the ZDJ block: whether clocks show seconds. Every entry follows the entry template.

### ZDJ-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Clock
- **What it does:** clocks show hours and minutes, or add seconds.
- **Rules and edge cases:**
  1. Hours and minutes is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; timers.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### ZDJ-002 Spoken time

- **Parent / sub-features:** Settings -> Interface -> Clock
- **What it does:** clocks are read in plain words.
- **Rules and edge cases:**
  1. Screen readers do not read every second, tested.
  2. Updates are announced at set steps, tested.
  3. Tests cover each, tested.
  4. Format follows the time format setting, tested.
  5. Words localize, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; timers.
- **Dependencies:** ZDJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken time behavior (unit tests).
  - [ ] Spoken time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### ZDJ-003 Digits

- **Parent / sub-features:** Settings -> Interface -> Clock
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Separators follow the locale, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; timers.
- **Dependencies:** ZDJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### ZDJ-004 Motion

- **Parent / sub-features:** Settings -> Interface -> Clock
- **What it does:** per-second updates follow the motion setting.
- **Rules and edge cases:**
  1. Reduced motion updates less often, tested.
  2. No flashing, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Exam timers keep their own rule, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; timers.
- **Dependencies:** ZDJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZDJ-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Clock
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
- **Repo placement:** Settings -> Interface; timers.
- **Dependencies:** ZDJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
