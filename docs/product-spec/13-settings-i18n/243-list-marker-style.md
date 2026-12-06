# 13.243 List marker style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PZL-001, PZL-002, PZL-003, PZL-004, PZL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PZL block: how bullets and numbers look in lists. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PZL-001 Marker choices

- **Parent / sub-features:** Settings -> Reading -> Lists
- **What it does:** bullets are dots, dashes or squares.
- **Rules and edge cases:**
  1. Dots are the default, tested.
  2. The setting applies to bullet lists only, tested.
  3. It persists per device, tested.
  4. A preview shows each, tested.
  5. Markers keep the contrast minimum, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Marker choices behavior (unit tests).
  - [ ] Marker choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Markers sit on the reading-start side.

### PZL-002 Number format

- **Parent / sub-features:** Settings -> Reading -> Lists
- **What it does:** ordered lists use digits, letters or locale numerals.
- **Rules and edge cases:**
  1. Digits are the default, tested.
  2. Locale numerals follow the numeral setting, tested.
  3. Nested levels keep their style, tested.
  4. Tests cover long lists, tested.
  5. Screen readers announce the number, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** PZL-001, the Settings reading options.
- **Acceptance:**
  - [ ] Number format behavior (unit tests).
  - [ ] Number format display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic-Indic digits are an option [unverified].

### PZL-003 List indent

- **Parent / sub-features:** Settings -> Reading -> Lists
- **What it does:** indent is narrow, standard or wide.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Nested levels step in evenly, tested.
  3. Narrow screens cap the indent, tested.
  4. The setting persists per device, tested.
  5. Tests cover three levels, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** PZL-001, the Settings reading options.
- **Acceptance:**
  - [ ] List indent behavior (unit tests).
  - [ ] List indent display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent grows toward the reading end.

### PZL-004 List spacing

- **Parent / sub-features:** Settings -> Reading -> Lists
- **What it does:** items sit tight or loose.
- **Rules and edge cases:**
  1. Tight is the default for short items, tested.
  2. Loose adds space between items, tested.
  3. Long items always keep space, tested.
  4. The setting persists per device, tested.
  5. Tests cover mixed lists, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** PZL-001, the Settings reading options.
- **Acceptance:**
  - [ ] List spacing behavior (unit tests).
  - [ ] List spacing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PZL-005 List settings reset

- **Parent / sub-features:** Settings -> Reading -> Lists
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
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** PZL-001, the Settings reading options.
- **Acceptance:**
  - [ ] List settings reset behavior (unit tests).
  - [ ] List settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
