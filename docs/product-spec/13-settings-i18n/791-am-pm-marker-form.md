# 13.791 Am pm marker form (detailed entries)

Header: repo checked at commit b069d1b. Template: `../00-entry-template.md`. Entry ids: IGK-001+.

This file details the IGK block: how morning and evening markers are written. Every entry follows the entry template.

### IGK-001 Style choices

- **Parent / sub-features:** Settings -> Dates -> Am pm marker form
- **What it does:** Latin, Arabic or none.
- **Rules and edge cases:**
  1. Locale default is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Dates; time.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### IGK-002 Languages

- **Parent / sub-features:** Settings -> Dates -> Am pm marker form
- **What it does:** Arabic markers are offered [unverified].
- **Rules and edge cases:**
  1. Both forms are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Dates; time.
- **Dependencies:** IGK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Languages behavior (unit tests).
  - [ ] Languages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker sits after the time in reading order.

### IGK-003 Screen readers

- **Parent / sub-features:** Settings -> Dates -> Am pm marker form
- **What it does:** dates and times are read in full.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Dates; time.
- **Dependencies:** IGK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker sits after the time in reading order.

### IGK-004 Scope

- **Parent / sub-features:** Settings -> Dates -> Am pm marker form
- **What it does:** the setting is separate from the calendar choice.
- **Rules and edge cases:**
  1. The scope is stated in text, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Dates; time.
- **Dependencies:** IGK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker sits after the time in reading order.

### IGK-005 Reset

- **Parent / sub-features:** Settings -> Dates -> Am pm marker form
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
- **Repo placement:** Settings -> Dates; time.
- **Dependencies:** IGK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
