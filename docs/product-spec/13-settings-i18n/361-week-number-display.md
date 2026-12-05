# 13.361 Week number display (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: PKW-001+.

This file details the PKW block: whether week numbers show on calendars. Every entry follows the entry template.

### PKW-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Weeks
- **What it does:** week numbers are hidden, shown by the local rule or by the standard rule.
- **Rules and edge cases:**
  1. Hidden is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PKW-002 Rule names

- **Parent / sub-features:** Settings -> Language -> Weeks
- **What it does:** each rule is named in text.
- **Rules and edge cases:**
  1. The rule is stated, tested.
  2. The first week is explained in a sentence, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Rules are proposals [unverified], tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** PKW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Rule names behavior (unit tests).
  - [ ] Rule names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### PKW-003 Calendar systems

- **Parent / sub-features:** Settings -> Language -> Weeks
- **What it does:** week numbers follow the chosen calendar.
- **Rules and edge cases:**
  1. Gregorian and Hijri are separate, tested.
  2. The Hijri view shows none unless chosen, tested.
  3. Tests cover each, tested.
  4. Digits follow the numeral setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** PKW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Calendar systems behavior (unit tests).
  - [ ] Calendar systems display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### PKW-004 Spoken form

- **Parent / sub-features:** Settings -> Language -> Weeks
- **What it does:** week numbers are spoken in words.
- **Rules and edge cases:**
  1. Screen readers say week and number, tested.
  2. Tests cover each, tested.
  3. Words localize, tested.
  4. No duplicate reading, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** PKW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### PKW-005 Reset

- **Parent / sub-features:** Settings -> Language -> Weeks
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
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** PKW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
