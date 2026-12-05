# 13.384 Phone field input mask (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: YZF-001+.

This file details the YZF block: how phone numbers are typed and shown. Every entry follows the entry template.

### YZF-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Phone fields
- **What it does:** fields format as you type, format on leaving or stay as typed.
- **Rules and edge cases:**
  1. Format on leaving is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### YZF-002 Digits

- **Parent / sub-features:** Settings -> Language -> Phone fields
- **What it does:** both digit sets are read.
- **Rules and edge cases:**
  1. Output follows the numeral setting, tested.
  2. Tests cover each, tested.
  3. Paste is cleaned, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** YZF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### YZF-003 Country codes

- **Parent / sub-features:** Settings -> Language -> Phone fields
- **What it does:** country codes are explicit.
- **Rules and edge cases:**
  1. The code is a separate field or a plus sign, tested.
  2. No guessing from the device, tested.
  3. Tests cover each, tested.
  4. Examples follow the locale, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** YZF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Country codes behavior (unit tests).
  - [ ] Country codes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YZF-004 Direction

- **Parent / sub-features:** Settings -> Language -> Phone fields
- **What it does:** numbers keep left to right order inside Arabic text.
- **Rules and edge cases:**
  1. Isolation marks are used, tested.
  2. Copy keeps the order, tested.
  3. Tests cover each, tested.
  4. Spoken digit by digit, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** YZF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers keep their order.

### YZF-005 Reset

- **Parent / sub-features:** Settings -> Language -> Phone fields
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
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** YZF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
