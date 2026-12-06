# 13.261 List date format (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LQB-001, LQB-002, LQB-003, LQB-004, LQB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LQB block: how dates show in lists and tables. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LQB-001 Date format choices

- **Parent / sub-features:** Settings -> Language and region -> Dates
- **What it does:** dates show as numeric, short or long.
- **Rules and edge cases:**
  1. Short is the default, tested.
  2. Numeric shows day, month and year in the locale's order, a proposal [unverified], tested.
  3. The choice persists per device, tested.
  4. A preview shows today's date in each, tested.
  5. The stored value is never changed by display, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language and region; lists and tables.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Date format choices behavior (unit tests).
  - [ ] Date format choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order and separators follow the locale.

### LQB-002 Calendar system

- **Parent / sub-features:** Settings -> Language and region -> Dates
- **What it does:** the calendar system follows the workspace or a device choice.
- **Rules and edge cases:**
  1. Gregorian is the default, tested.
  2. Other calendars are options and proposals [unverified], tested.
  3. The stored date stays one fixed form, tested.
  4. Conversion happens at display only, tested.
  5. Tests cover boundary dates, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Language and region; lists and tables.
- **Dependencies:** LQB-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Calendar system behavior (unit tests).
  - [ ] Calendar system display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Month names localize; no religious date is assumed.

### LQB-003 Relative dates

- **Parent / sub-features:** Settings -> Language and region -> Dates
- **What it does:** recent dates can show as today, yesterday or a weekday.
- **Rules and edge cases:**
  1. Relative is on by default for the last seven days, tested.
  2. Older dates show in the chosen format, tested.
  3. Hover or focus shows the full date, tested.
  4. Screen readers read the full date, tested.
  5. Tests cover time zones, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Language and region; lists and tables.
- **Dependencies:** LQB-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Relative dates behavior (unit tests).
  - [ ] Relative dates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Words localize.

### LQB-004 Digits in dates

- **Parent / sub-features:** Settings -> Language and region -> Dates
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Western digits are the default, tested.
  2. Eastern Arabic digits are an option, tested.
  3. Mixed digit sets never show in one date, tested.
  4. Tests cover both, tested.
  5. Sorting uses stored values, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; lists and tables.
- **Dependencies:** LQB-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Digits in dates behavior (unit tests).
  - [ ] Digits in dates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits localize on request only.

### LQB-005 Date format reset

- **Parent / sub-features:** Settings -> Language and region -> Dates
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
- **Repo placement:** Settings -> Language and region; lists and tables.
- **Dependencies:** LQB-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Date format reset behavior (unit tests).
  - [ ] Date format reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
