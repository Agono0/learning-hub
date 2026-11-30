# 13.340 Percentage display format (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: BFL-001+.

This file details the BFL block: how percent values are written. Every entry follows the entry template.

### BFL-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Percent values
- **What it does:** percent values show as 85%, 85 percent or a fraction.
- **Rules and edge cases:**
  1. 85% is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; results.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BFL-002 Sign position

- **Parent / sub-features:** Settings -> Interface -> Percent values
- **What it does:** the percent sign follows the locale.
- **Rules and edge cases:**
  1. Arabic shows the sign by locale rules [unverified], tested.
  2. Space rules follow the locale, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; results.
- **Dependencies:** BFL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Sign position behavior (unit tests).
  - [ ] Sign position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sign position follows the locale.

### BFL-003 Decimals

- **Parent / sub-features:** Settings -> Interface -> Percent values
- **What it does:** decimals follow the number setting.
- **Rules and edge cases:**
  1. Decimal mark follows the setting, tested.
  2. Digits follow the numeral setting, tested.
  3. Rounding never hides a fail, tested.
  4. Tests cover each, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; results.
- **Dependencies:** BFL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Decimals behavior (unit tests).
  - [ ] Decimals display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### BFL-004 Spoken form

- **Parent / sub-features:** Settings -> Interface -> Percent values
- **What it does:** percent values are spoken in words.
- **Rules and edge cases:**
  1. Screen readers say percent, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Fractions are read as fractions, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; results.
- **Dependencies:** BFL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### BFL-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Percent values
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
- **Repo placement:** Settings -> Interface; results.
- **Dependencies:** BFL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
