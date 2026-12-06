# 13.235 Reading theme schedule (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FWB-001, FWB-002, FWB-003, FWB-004, FWB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FWB block: switching the reading theme by time of day. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FWB-001 Schedule on or off

- **Parent / sub-features:** Settings -> Reading -> Theme schedule
- **What it does:** the schedule is off by default.
- **Rules and edge cases:**
  1. Default is off, tested.
  2. A manual choice always wins until the next change time, tested.
  3. The setting persists per device, tested.
  4. It applies to reading surfaces, tested.
  5. The next change time shows in settings, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Schedule on or off behavior (unit tests).
  - [ ] Schedule on or off display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Times use the workspace time format.

### FWB-002 Schedule times

- **Parent / sub-features:** Settings -> Reading -> Theme schedule
- **What it does:** the learner picks day and night start times.
- **Rules and edge cases:**
  1. Defaults are proposals [unverified], tested.
  2. Times use the device clock and zone, tested.
  3. A zone change recalculates times, tested.
  4. Equal times are rejected with a message, tested.
  5. Tests cover daylight changes, tested.
- **Data:** Per-device times.
- **API and events:** Local persistence; no network calls.
- **UI:** Time pickers.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** FWB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Schedule times behavior (unit tests).
  - [ ] Schedule times display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### FWB-003 Schedule themes

- **Parent / sub-features:** Settings -> Reading -> Theme schedule
- **What it does:** the learner picks a theme for each part of the day.
- **Rules and edge cases:**
  1. Choices come from the existing reading themes, tested.
  2. Contrast minimums hold in each, tested.
  3. A preview shows both, tested.
  4. Missing themes fall back to default, tested.
  5. Tests cover each pair, tested.
- **Data:** Per-device choices.
- **API and events:** Local persistence; no network calls.
- **UI:** Pickers.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** FWB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Schedule themes behavior (unit tests).
  - [ ] Schedule themes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FWB-004 Schedule and system theme

- **Parent / sub-features:** Settings -> Reading -> Theme schedule
- **What it does:** the schedule can follow the system theme instead.
- **Rules and edge cases:**
  1. Follow system is an option, tested.
  2. It overrides times while on, tested.
  3. Switching back restores times, tested.
  4. No data leaves the device, tested.
  5. Tests cover the switch, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** FWB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Schedule and system theme behavior (unit tests).
  - [ ] Schedule and system theme display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FWB-005 Schedule reset

- **Parent / sub-features:** Settings -> Reading -> Theme schedule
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
- **Dependencies:** FWB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Schedule reset behavior (unit tests).
  - [ ] Schedule reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
