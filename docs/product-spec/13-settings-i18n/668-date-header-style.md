# 13.668 Date header style (detailed entries)

Header: repo checked at commit f0c77b6. Template: `../00-entry-template.md`. Entry ids: EOO-001+.

This file details the EOO block: how date headers look in long lists. Every entry follows the entry template.

### EOO-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Date header style
- **What it does:** none, plain or sticky.
- **Rules and edge cases:**
  1. Sticky is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### EOO-002 Calendar

- **Parent / sub-features:** Settings -> Reading -> Date header style
- **What it does:** dates follow the calendar setting.
- **Rules and edge cases:**
  1. Both calendars are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** EOO-001, the Settings interface options.
- **Acceptance:**
  - [ ] Calendar behavior (unit tests).
  - [ ] Calendar display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their own direction.

### EOO-003 Digits

- **Parent / sub-features:** Settings -> Reading -> Date header style
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** EOO-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their own direction.

### EOO-004 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Date header style
- **What it does:** headers are real headings.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** EOO-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their own direction.

### EOO-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Date header style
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
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** EOO-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
