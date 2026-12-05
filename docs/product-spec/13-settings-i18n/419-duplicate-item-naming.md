# 13.419 Duplicate item naming (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: SBH-001+.

This file details the SBH block: how a copy of an item is named. Every entry follows the entry template.

### SBH-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Copies
- **What it does:** copies add a word, a number or ask for a name.
- **Rules and edge cases:**
  1. Add a number is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### SBH-002 Wording

- **Parent / sub-features:** Settings -> Interface -> Copies
- **What it does:** the added word localizes.
- **Rules and edge cases:**
  1. Order follows the reading direction, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Spoken in words, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** SBH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Added word sits by the reading rules.

### SBH-003 Digits

- **Parent / sub-features:** Settings -> Interface -> Copies
- **What it does:** numbers follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Search finds both, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** SBH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### SBH-004 Length

- **Parent / sub-features:** Settings -> Interface -> Copies
- **What it does:** long names are shortened safely.
- **Rules and edge cases:**
  1. Cuts never split a letter join, tested.
  2. The full name stays reachable, tested.
  3. Tests cover each, tested.
  4. Limits are shown, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** SBH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Length behavior (unit tests).
  - [ ] Length display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts respect Arabic joins [unverified].

### SBH-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Copies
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
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** SBH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
