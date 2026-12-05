# 13.787 Secondary date line (detailed entries)

Header: repo checked at commit b069d1b. Template: `../00-entry-template.md`. Entry ids: BSO-001+.

This file details the BSO block: whether a second calendar date shows under dates. Every entry follows the entry template.

### BSO-001 Style choices

- **Parent / sub-features:** Settings -> Dates -> Secondary date line
- **What it does:** off or a chosen calendar.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Dates; calendars.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BSO-002 Opt in

- **Parent / sub-features:** Settings -> Dates -> Secondary date line
- **What it does:** the second line is off until chosen.
- **Rules and edge cases:**
  1. Dates for religious calendars are proposals [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Dates; calendars.
- **Dependencies:** BSO-001, the Settings interface options.
- **Acceptance:**
  - [ ] Opt in behavior (unit tests).
  - [ ] Opt in display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their own direction.

### BSO-003 Screen readers

- **Parent / sub-features:** Settings -> Dates -> Secondary date line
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
- **Repo placement:** Settings -> Dates; calendars.
- **Dependencies:** BSO-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their own direction.

### BSO-004 Scope

- **Parent / sub-features:** Settings -> Dates -> Secondary date line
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
- **Repo placement:** Settings -> Dates; calendars.
- **Dependencies:** BSO-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their own direction.

### BSO-005 Reset

- **Parent / sub-features:** Settings -> Dates -> Secondary date line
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
- **Repo placement:** Settings -> Dates; calendars.
- **Dependencies:** BSO-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
