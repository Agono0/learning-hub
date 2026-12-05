# 13.609 Automatic retry behavior (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Entry ids: FYS-001+.

This file details the FYS block: whether failed transfers try again by themselves. Every entry follows the entry template.

### FYS-001 Style choices

- **Parent / sub-features:** Settings -> Performance -> Automatic retry behavior
- **What it does:** never, a few times or until it works.
- **Rules and edge cases:**
  1. A few times is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Performance; transfers.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### FYS-002 Notice

- **Parent / sub-features:** Settings -> Performance -> Automatic retry behavior
- **What it does:** each retry is visible.
- **Rules and edge cases:**
  1. A plain line says what is happening, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; transfers.
- **Dependencies:** FYS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Notice behavior (unit tests).
  - [ ] Notice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FYS-003 Control

- **Parent / sub-features:** Settings -> Performance -> Automatic retry behavior
- **What it does:** stop is always one action.
- **Rules and edge cases:**
  1. Stop is a labelled button, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; transfers.
- **Dependencies:** FYS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FYS-004 Data

- **Parent / sub-features:** Settings -> Performance -> Automatic retry behavior
- **What it does:** retries respect the data saver rules.
- **Rules and edge cases:**
  1. Rules are not changed here, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; transfers.
- **Dependencies:** FYS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Data behavior (unit tests).
  - [ ] Data display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FYS-005 Reset

- **Parent / sub-features:** Settings -> Performance -> Automatic retry behavior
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
- **Repo placement:** Settings -> Performance; transfers.
- **Dependencies:** FYS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
