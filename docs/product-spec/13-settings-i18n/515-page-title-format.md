# 13.515 Page title format (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: WDF-001+.

This file details the WDF block: how the window or tab title is written. Every entry follows the entry template.

### WDF-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Page title format
- **What it does:** titles show the page, the app and page, or the page and section.
- **Rules and edge cases:**
  1. Page and app is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; titles.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### WDF-002 History

- **Parent / sub-features:** Settings -> Appearance -> Page title format
- **What it does:** titles help tell tabs apart.
- **Rules and edge cases:**
  1. The page name comes first, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; titles.
- **Dependencies:** WDF-001, the Settings interface options.
- **Acceptance:**
  - [ ] History behavior (unit tests).
  - [ ] History display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Separator keeps its place in the reading order [unverified].

### WDF-003 Language

- **Parent / sub-features:** Settings -> Appearance -> Page title format
- **What it does:** titles follow the app language.
- **Rules and edge cases:**
  1. Digits follow the numeral setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; titles.
- **Dependencies:** WDF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Separator keeps its place in the reading order [unverified].

### WDF-004 Screen readers

- **Parent / sub-features:** Settings -> Appearance -> Page title format
- **What it does:** title changes are announced on navigation.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; titles.
- **Dependencies:** WDF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Separator keeps its place in the reading order [unverified].

### WDF-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Page title format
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
- **Repo placement:** Settings -> Appearance; titles.
- **Dependencies:** WDF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
