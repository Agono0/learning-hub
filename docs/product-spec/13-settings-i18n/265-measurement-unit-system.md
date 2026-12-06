# 13.265 Measurement unit system (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QSV-001, QSV-002, QSV-003, QSV-004, QSV-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QSV block: metric or imperial display where content has units. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QSV-001 Unit system choice

- **Parent / sub-features:** Settings -> Language and region -> Units
- **What it does:** units show metric, imperial or as written.
- **Rules and edge cases:**
  1. As written is the default, tested.
  2. Conversion happens at display only, tested.
  3. Converted values show the original on hover, tested.
  4. The choice persists per device, tested.
  5. Exam content is never converted, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Language and region; content with units.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Unit system choice behavior (unit tests).
  - [ ] Unit system choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Unit names localize.

### QSV-002 Conversion precision

- **Parent / sub-features:** Settings -> Language and region -> Units
- **What it does:** converted values round to a stated number of digits.
- **Rules and edge cases:**
  1. Two decimals by default, tested.
  2. The rule is stated in help, tested.
  3. Rounding is shown as approximate, tested.
  4. Tests cover values, tested.
  5. No conversion for ambiguous units, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Language and region; content with units.
- **Dependencies:** QSV-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Conversion precision behavior (unit tests).
  - [ ] Conversion precision display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### QSV-003 Temperature and distance

- **Parent / sub-features:** Settings -> Language and region -> Units
- **What it does:** temperature and distance units convert by the same choice.
- **Rules and edge cases:**
  1. Celsius and Fahrenheit follow the choice, tested.
  2. Kilometers and miles follow the choice, tested.
  3. Units are labeled, tested.
  4. Tests cover each, tested.
  5. Unsupported units stay as written, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; content with units.
- **Dependencies:** QSV-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Temperature and distance behavior (unit tests).
  - [ ] Temperature and distance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Symbols follow the locale.

### QSV-004 Units and accessibility

- **Parent / sub-features:** Settings -> Language and region -> Units
- **What it does:** unit labels are readable by screen readers.
- **Rules and edge cases:**
  1. Units are spoken in full words, tested.
  2. Abbreviations have text names, tested.
  3. Converted values are marked as converted, tested.
  4. Tests cover each, tested.
  5. No unit is color-coded, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; content with units.
- **Dependencies:** QSV-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Units and accessibility behavior (unit tests).
  - [ ] Units and accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Words localize.

### QSV-005 Unit settings reset

- **Parent / sub-features:** Settings -> Language and region -> Units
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
- **Repo placement:** Settings -> Language and region; content with units.
- **Dependencies:** QSV-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Unit settings reset behavior (unit tests).
  - [ ] Unit settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
