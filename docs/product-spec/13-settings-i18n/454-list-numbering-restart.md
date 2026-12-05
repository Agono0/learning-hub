# 13.454 List numbering restart (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: QKB-001+.

This file details the QKB block: how numbered lists continue after a break. Every entry follows the entry template.

### QKB-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> List numbering
- **What it does:** a list restarts at one or continues from the last number.
- **Rules and edge cases:**
  1. Restart is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QKB-002 Numerals

- **Parent / sub-features:** Settings -> Reading -> List numbering
- **What it does:** numbers use the numeral setting.
- **Rules and edge cases:**
  1. Digits follow the locale, tested.
  2. Both sets are read correctly, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** QKB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Numerals behavior (unit tests).
  - [ ] Numerals display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers sit on the start side.

### QKB-003 Nested lists

- **Parent / sub-features:** Settings -> Reading -> List numbering
- **What it does:** nested lists number on their own.
- **Rules and edge cases:**
  1. Style follows the list marker setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** QKB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Nested lists behavior (unit tests).
  - [ ] Nested lists display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers sit on the start side.

### QKB-004 Screen readers

- **Parent / sub-features:** Settings -> Reading -> List numbering
- **What it does:** position in the list is announced.
- **Rules and edge cases:**
  1. Counts are correct, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** QKB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers sit on the start side.

### QKB-005 Reset

- **Parent / sub-features:** Settings -> Reading -> List numbering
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
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** QKB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
