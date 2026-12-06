# 13.263 Week start display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NZG-001, NZG-002, NZG-003, NZG-004, NZG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NZG block: which day a week starts on in calendars. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NZG-001 Week start choices

- **Parent / sub-features:** Settings -> Language and region -> Week
- **What it does:** the week starts on Saturday, Sunday or Monday.
- **Rules and edge cases:**
  1. Follow the locale is the default, tested.
  2. Locale defaults are proposals [unverified], tested.
  3. The choice persists per device, tested.
  4. A preview calendar shows each, tested.
  5. Stored dates are unchanged, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language and region; calendars.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Week start choices behavior (unit tests).
  - [ ] Week start choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Day names localize.

### NZG-002 Weekend marking

- **Parent / sub-features:** Settings -> Language and region -> Week
- **What it does:** weekend days can be marked.
- **Rules and edge cases:**
  1. Marking is off by default, tested.
  2. The days come from the locale or a choice, tested.
  3. Marks are not color only, tested.
  4. Tests cover each, tested.
  5. Stored dates are unchanged, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Language and region; calendars.
- **Dependencies:** NZG-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Weekend marking behavior (unit tests).
  - [ ] Weekend marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Weekend days differ by region [unverified].

### NZG-003 Week numbers

- **Parent / sub-features:** Settings -> Language and region -> Week
- **What it does:** week numbers can show beside weeks.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. Numbering rules follow the week start, tested.
  3. The rule is stated in help, tested.
  4. Screen readers read the number, tested.
  5. Tests cover year edges, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Language and region; calendars.
- **Dependencies:** NZG-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Week numbers behavior (unit tests).
  - [ ] Week numbers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### NZG-004 Week start in exams

- **Parent / sub-features:** Settings -> Language and region -> Week
- **What it does:** exam calendars follow this setting.
- **Rules and edge cases:**
  1. Exam schedule views use the same start, tested.
  2. Changing it never moves an exam, tested.
  3. Counts per week update, tested.
  4. Tests cover each start, tested.
  5. Teachers can still set a workspace default, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; calendars.
- **Dependencies:** NZG-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Week start in exams behavior (unit tests).
  - [ ] Week start in exams display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NZG-005 Week start reset

- **Parent / sub-features:** Settings -> Language and region -> Week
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
- **Repo placement:** Settings -> Language and region; calendars.
- **Dependencies:** NZG-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Week start reset behavior (unit tests).
  - [ ] Week start reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
