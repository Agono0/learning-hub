# 13.385 Numeric keypad type (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: ZBG-001+.

This file details the ZBG block: which on-screen keys numeric fields show. Every entry follows the entry template.

### ZBG-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Number entry
- **What it does:** fields show a number pad, a phone pad or the full keyboard.
- **Rules and edge cases:**
  1. Number pad is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; touch.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### ZBG-002 Digit sets

- **Parent / sub-features:** Settings -> Interface -> Number entry
- **What it does:** the pad follows the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets can be typed, tested.
  2. Output is cleaned, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; touch.
- **Dependencies:** ZBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digit sets behavior (unit tests).
  - [ ] Digit sets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### ZBG-003 Decimal and sign

- **Parent / sub-features:** Settings -> Interface -> Number entry
- **What it does:** decimal and minus keys appear when needed.
- **Rules and edge cases:**
  1. Keys follow the field's rule, tested.
  2. The decimal mark follows the number setting, tested.
  3. Tests cover each, tested.
  4. Help text names the keys, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; touch.
- **Dependencies:** ZBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Decimal and sign behavior (unit tests).
  - [ ] Decimal and sign display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### ZBG-004 Switch to full keyboard

- **Parent / sub-features:** Settings -> Interface -> Number entry
- **What it does:** the full keyboard is always one tap away.
- **Rules and edge cases:**
  1. A labeled key switches, tested.
  2. Typed text is kept, tested.
  3. Tests cover each, tested.
  4. Focus is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; touch.
- **Dependencies:** ZBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Switch to full keyboard behavior (unit tests).
  - [ ] Switch to full keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### ZBG-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Number entry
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
- **Repo placement:** Settings -> Interface; touch.
- **Dependencies:** ZBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
