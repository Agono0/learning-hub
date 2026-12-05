# 13.469 Tabular figures display (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: JLZ-001+.

This file details the JLZ block: whether digits share one width in tables. Every entry follows the entry template.

### JLZ-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Tabular figures display
- **What it does:** figures are proportional or tabular.
- **Rules and edge cases:**
  1. Tabular in tables is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; numbers.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JLZ-002 Columns

- **Parent / sub-features:** Settings -> Reading -> Tabular figures display
- **What it does:** tabular digits keep columns aligned.
- **Rules and edge cases:**
  1. Tests cover long columns, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; numbers.
- **Dependencies:** JLZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Columns behavior (unit tests).
  - [ ] Columns display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers keep their own direction.

### JLZ-003 Numerals

- **Parent / sub-features:** Settings -> Reading -> Tabular figures display
- **What it does:** both digit sets are covered.
- **Rules and edge cases:**
  1. Fallback faces are tested [unverified], tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; numbers.
- **Dependencies:** JLZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Numerals behavior (unit tests).
  - [ ] Numerals display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers keep their own direction.

### JLZ-004 Copy

- **Parent / sub-features:** Settings -> Reading -> Tabular figures display
- **What it does:** copy gives plain digits.
- **Rules and edge cases:**
  1. Search is unchanged, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; numbers.
- **Dependencies:** JLZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Copy behavior (unit tests).
  - [ ] Copy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers keep their own direction.

### JLZ-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Tabular figures display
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
- **Repo placement:** Settings -> Reading; numbers.
- **Dependencies:** JLZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
