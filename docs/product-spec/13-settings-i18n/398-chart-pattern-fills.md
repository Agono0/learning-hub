# 13.398 Chart pattern fills (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: QDZ-001+.

This file details the QDZ block: how chart areas are told apart. Every entry follows the entry template.

### QDZ-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Charts
- **What it does:** charts use colors, colors with patterns or patterns only.
- **Rules and edge cases:**
  1. Colors with patterns is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; charts.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QDZ-002 Table form

- **Parent / sub-features:** Settings -> Accessibility -> Charts
- **What it does:** every chart has a table form.
- **Rules and edge cases:**
  1. A link opens it, tested.
  2. The table is a real table, tested.
  3. Tests cover each, tested.
  4. Digits follow the numeral setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; charts.
- **Dependencies:** QDZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Table form behavior (unit tests).
  - [ ] Table form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### QDZ-003 Contrast

- **Parent / sub-features:** Settings -> Accessibility -> Charts
- **What it does:** patterns keep enough contrast.
- **Rules and edge cases:**
  1. Pairs are distinct in grayscale, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Legends match patterns, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; charts.
- **Dependencies:** QDZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QDZ-004 Print

- **Parent / sub-features:** Settings -> Accessibility -> Charts
- **What it does:** patterns survive printing.
- **Rules and edge cases:**
  1. Black and white print stays readable, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No color-only meaning, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; charts.
- **Dependencies:** QDZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QDZ-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Charts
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
- **Repo placement:** Settings -> Accessibility; charts.
- **Dependencies:** QDZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
