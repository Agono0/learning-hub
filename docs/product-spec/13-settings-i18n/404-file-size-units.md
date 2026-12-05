# 13.404 File size units (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: YMJ-001+.

This file details the YMJ block: how file sizes are written. Every entry follows the entry template.

### YMJ-001 Style choices

- **Parent / sub-features:** Settings -> Language -> File sizes
- **What it does:** sizes show in KB and MB, in KiB and MiB or in plain words.
- **Rules and edge cases:**
  1. KB and MB is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; data.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### YMJ-002 Digits

- **Parent / sub-features:** Settings -> Language -> File sizes
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Decimal mark follows the number setting, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Rounding is stated, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; data.
- **Dependencies:** YMJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### YMJ-003 Unit names

- **Parent / sub-features:** Settings -> Language -> File sizes
- **What it does:** unit names are explained.
- **Rules and edge cases:**
  1. A short note says what each means, tested.
  2. Names localize, tested.
  3. Tests cover each, tested.
  4. Spoken in words, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; data.
- **Dependencies:** YMJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Unit names behavior (unit tests).
  - [ ] Unit names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YMJ-004 Limits

- **Parent / sub-features:** Settings -> Language -> File sizes
- **What it does:** limits show in the same units.
- **Rules and edge cases:**
  1. Upload limits use the same unit, tested.
  2. Tests cover each, tested.
  3. Errors name the limit, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; data.
- **Dependencies:** YMJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Limits behavior (unit tests).
  - [ ] Limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YMJ-005 Reset

- **Parent / sub-features:** Settings -> Language -> File sizes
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
- **Repo placement:** Settings -> Language; data.
- **Dependencies:** YMJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
