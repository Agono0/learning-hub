# 13.396 Table sort indicator (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: NBV-001+.

This file details the NBV block: how sorted columns are marked. Every entry follows the entry template.

### NBV-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Tables
- **What it does:** a sorted column shows an arrow, a word or both.
- **Rules and edge cases:**
  1. Arrow and word is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NBV-002 Spoken state

- **Parent / sub-features:** Settings -> Interface -> Tables
- **What it does:** sort state is spoken.
- **Rules and edge cases:**
  1. Ascending and descending are words, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** NBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken state behavior (unit tests).
  - [ ] Spoken state display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NBV-003 Arrow direction

- **Parent / sub-features:** Settings -> Interface -> Tables
- **What it does:** arrows are clear in both directions.
- **Rules and edge cases:**
  1. Up and down are unambiguous, tested.
  2. Shapes differ, not only color, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** NBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arrow direction behavior (unit tests).
  - [ ] Arrow direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NBV-004 Keyboard use

- **Parent / sub-features:** Settings -> Interface -> Tables
- **What it does:** headers sort by keyboard.
- **Rules and edge cases:**
  1. Enter or Space sorts, tested.
  2. Focus ring is visible, tested.
  3. Tests cover each, tested.
  4. Order resets in one action, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** NBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard use behavior (unit tests).
  - [ ] Keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Header order follows the reading direction.

### NBV-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Tables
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
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** NBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
