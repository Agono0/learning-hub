# 13.490 Arabic sort collation (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: QWX-001+.

This file details the QWX block: how Arabic words are ordered in lists. Every entry follows the entry template.

### QWX-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Arabic sort collation
- **What it does:** order follows the locale rules or the plain letter order.
- **Rules and edge cases:**
  1. Locale rules is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; sorting.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QWX-002 Rules

- **Parent / sub-features:** Settings -> Language -> Arabic sort collation
- **What it does:** the rule set is stated in text.
- **Rules and edge cases:**
  1. Letter variants are grouped as the locale does [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; sorting.
- **Dependencies:** QWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Rules behavior (unit tests).
  - [ ] Rules display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].

### QWX-003 Marks

- **Parent / sub-features:** Settings -> Language -> Arabic sort collation
- **What it does:** marks do not change the order.
- **Rules and edge cases:**
  1. Tashkeel is ignored in sorting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; sorting.
- **Dependencies:** QWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Marks behavior (unit tests).
  - [ ] Marks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].

### QWX-004 Mixed text

- **Parent / sub-features:** Settings -> Language -> Arabic sort collation
- **What it does:** Latin and Arabic sort in stated groups.
- **Rules and edge cases:**
  1. Group order is stated, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; sorting.
- **Dependencies:** QWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mixed text behavior (unit tests).
  - [ ] Mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].

### QWX-005 Reset

- **Parent / sub-features:** Settings -> Language -> Arabic sort collation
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
- **Repo placement:** Settings -> Language; sorting.
- **Dependencies:** QWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
