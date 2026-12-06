# 13.276 Tab bar label display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DFZ-001, DFZ-002, DFZ-003, DFZ-004, DFZ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DFZ block: whether tab bar icons show text labels. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DFZ-001 Label modes

- **Parent / sub-features:** Settings -> Interface -> Tab bar
- **What it does:** labels show always, for the selected tab only or never.
- **Rules and edge cases:**
  1. Always is the default, tested.
  2. Never keeps accessible names, tested.
  3. The choice persists per device, tested.
  4. A preview bar shows each, tested.
  5. Labels never truncate without a tooltip, tested.
- **Data:** Per-device mode.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Label modes behavior (unit tests).
  - [ ] Label modes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels localize; order follows the reading direction.

### DFZ-002 Label length

- **Parent / sub-features:** Settings -> Interface -> Tab bar
- **What it does:** long labels shorten safely.
- **Rules and edge cases:**
  1. A short form exists for each tab, tested.
  2. Short forms keep the meaning, tested.
  3. Screen readers read the full name, tested.
  4. Tests cover long languages, tested.
  5. No label is cut mid-word, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** DFZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Label length behavior (unit tests).
  - [ ] Label length display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Short forms are translated, not machine cut.

### DFZ-003 Tab order

- **Parent / sub-features:** Settings -> Interface -> Tab bar
- **What it does:** the tab order is fixed and keyboard reachable.
- **Rules and edge cases:**
  1. Order is stated in help, tested.
  2. Arrow keys move between tabs, tested.
  3. Enter opens a tab, tested.
  4. Focus ring is always visible, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** DFZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Tab order behavior (unit tests).
  - [ ] Tab order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### DFZ-004 Badges on tabs

- **Parent / sub-features:** Settings -> Interface -> Tab bar
- **What it does:** badges show counts as text.
- **Rules and edge cases:**
  1. Counts cap at ninety-nine plus, tested.
  2. Badges have text names, tested.
  3. Colors are not the only cue, tested.
  4. Badges can be turned off, tested.
  5. Tests cover each, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** DFZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Badges on tabs behavior (unit tests).
  - [ ] Badges on tabs display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### DFZ-005 Tab bar reset

- **Parent / sub-features:** Settings -> Interface -> Tab bar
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
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** DFZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Tab bar reset behavior (unit tests).
  - [ ] Tab bar reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
