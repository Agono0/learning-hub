# 13.405 Date separator style (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: ZNK-001+.

This file details the ZNK block: which mark sits between day, month and year. Every entry follows the entry template.

### ZNK-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Date separators
- **What it does:** dates use slashes, dashes or dots.
- **Rules and edge cases:**
  1. Slashes is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### ZNK-002 Order

- **Parent / sub-features:** Settings -> Language -> Date separators
- **What it does:** order follows the date format setting.
- **Rules and edge cases:**
  1. Separator and order are separate choices, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Ambiguous input asks for a confirm, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** ZNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Order behavior (unit tests).
  - [ ] Order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### ZNK-003 Direction

- **Parent / sub-features:** Settings -> Language -> Date separators
- **What it does:** dates keep their order inside Arabic text.
- **Rules and edge cases:**
  1. Isolation marks are used, tested.
  2. Copy keeps the order, tested.
  3. Tests cover each, tested.
  4. Spoken as a date, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** ZNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their order.

### ZNK-004 Digits

- **Parent / sub-features:** Settings -> Language -> Date separators
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Paste is cleaned, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** ZNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### ZNK-005 Reset

- **Parent / sub-features:** Settings -> Language -> Date separators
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
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** ZNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
