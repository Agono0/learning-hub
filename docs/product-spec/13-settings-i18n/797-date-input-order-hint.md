# 13.797 Date input order hint (detailed entries)

Header: repo checked at commit b069d1b. Template: `../00-entry-template.md`. Entry ids: WGN-001+.

This file details the WGN block: whether date fields show the expected order. Every entry follows the entry template.

### WGN-001 Style choices

- **Parent / sub-features:** Settings -> Dates -> Date input order hint
- **What it does:** hidden or shown.
- **Rules and edge cases:**
  1. Shown is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Dates; dates.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### WGN-002 Locale

- **Parent / sub-features:** Settings -> Dates -> Date input order hint
- **What it does:** the order follows the date format.
- **Rules and edge cases:**
  1. Preview shows each, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Dates; dates.
- **Dependencies:** WGN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Locale behavior (unit tests).
  - [ ] Locale display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### WGN-003 Screen readers

- **Parent / sub-features:** Settings -> Dates -> Date input order hint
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
- **Repo placement:** Settings -> Dates; dates.
- **Dependencies:** WGN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### WGN-004 Scope

- **Parent / sub-features:** Settings -> Dates -> Date input order hint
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
- **Repo placement:** Settings -> Dates; dates.
- **Dependencies:** WGN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### WGN-005 Reset

- **Parent / sub-features:** Settings -> Dates -> Date input order hint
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
- **Repo placement:** Settings -> Dates; dates.
- **Dependencies:** WGN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
