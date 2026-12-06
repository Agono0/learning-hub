# 13.258 Row hover highlight (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HVJ-001, HVJ-002, HVJ-003, HVJ-004, HVJ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HVJ block: whether rows highlight under the pointer or focus. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HVJ-001 Highlight modes

- **Parent / sub-features:** Settings -> Accessibility -> Row highlight
- **What it does:** rows highlight on hover, on focus, both or never.
- **Rules and edge cases:**
  1. Both is the default, tested.
  2. Never keeps selection marks, tested.
  3. The choice persists per device, tested.
  4. A preview list shows each, tested.
  5. Contrast meets the minimum, tested.
- **Data:** Per-device mode.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; lists and tables.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Highlight modes behavior (unit tests).
  - [ ] Highlight modes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HVJ-002 Highlight strength

- **Parent / sub-features:** Settings -> Accessibility -> Row highlight
- **What it does:** strength is subtle, standard or strong.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Strong keeps text contrast, tested.
  3. The choice persists per device, tested.
  4. The preview updates, tested.
  5. Tests cover themes, tested.
- **Data:** Per-device strength.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Accessibility; lists and tables.
- **Dependencies:** HVJ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Highlight strength behavior (unit tests).
  - [ ] Highlight strength display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HVJ-003 Highlight and selection

- **Parent / sub-features:** Settings -> Accessibility -> Row highlight
- **What it does:** selected rows differ from hovered rows.
- **Rules and edge cases:**
  1. Selection uses a distinct mark, tested.
  2. A hovered selected row shows both, tested.
  3. Colors are not the only cue, tested.
  4. Tests cover overlap, tested.
  5. Screen readers hear the selected state, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; lists and tables.
- **Dependencies:** HVJ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Highlight and selection behavior (unit tests).
  - [ ] Highlight and selection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks sit at the reading-start side.

### HVJ-004 Zebra rows

- **Parent / sub-features:** Settings -> Accessibility -> Row highlight
- **What it does:** alternate row shading is optional.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. On uses a subtle tint, tested.
  3. Contrast stays above the minimum, tested.
  4. Printing keeps the tint off, tested.
  5. Tests cover long tables, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Accessibility; lists and tables.
- **Dependencies:** HVJ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Zebra rows behavior (unit tests).
  - [ ] Zebra rows display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HVJ-005 Row highlight reset

- **Parent / sub-features:** Settings -> Accessibility -> Row highlight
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
- **Repo placement:** Settings -> Accessibility; lists and tables.
- **Dependencies:** HVJ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Row highlight reset behavior (unit tests).
  - [ ] Row highlight reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
