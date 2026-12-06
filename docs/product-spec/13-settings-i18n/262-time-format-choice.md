# 13.262 Time format choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MXD-001, MXD-002, MXD-003, MXD-004, MXD-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MXD block: twelve or twenty-four hour clock display. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MXD-001 Clock choices

- **Parent / sub-features:** Settings -> Language and region -> Time
- **What it does:** the clock shows twelve or twenty-four hours.
- **Rules and edge cases:**
  1. Follow the locale is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows the current time, tested.
  4. Stored times use one fixed zone form, tested.
  5. Display never changes stored values, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Clock choices behavior (unit tests).
  - [ ] Clock choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Morning and evening markers localize.

### MXD-002 Seconds display

- **Parent / sub-features:** Settings -> Language and region -> Time
- **What it does:** seconds can show in timers only.
- **Rules and edge cases:**
  1. Off for clocks, on for timers, tested.
  2. The choice is fixed in this entry, tested.
  3. Timers always show seconds, tested.
  4. Screen readers read minutes by default, tested.
  5. Tests cover timers, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** MXD-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Seconds display behavior (unit tests).
  - [ ] Seconds display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### MXD-003 Time zone label

- **Parent / sub-features:** Settings -> Language and region -> Time
- **What it does:** times show the zone when it differs from the device.
- **Rules and edge cases:**
  1. The label is short text, tested.
  2. Hover or focus shows the full name, tested.
  3. Zone changes recalculate display, tested.
  4. Daylight changes are handled by the platform, tested.
  5. Tests cover changes, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** MXD-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Time zone label behavior (unit tests).
  - [ ] Time zone label display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Zone names localize.

### MXD-004 Time input

- **Parent / sub-features:** Settings -> Language and region -> Time
- **What it does:** time fields accept the chosen format.
- **Rules and edge cases:**
  1. Both formats are accepted on input, tested.
  2. Ambiguous input asks for a confirm, tested.
  3. Invalid input shows a clear message, tested.
  4. Pickers follow the chosen format, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** MXD-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Time input behavior (unit tests).
  - [ ] Time input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits in either set are read.

### MXD-005 Time format reset

- **Parent / sub-features:** Settings -> Language and region -> Time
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
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** MXD-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Time format reset behavior (unit tests).
  - [ ] Time format reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
