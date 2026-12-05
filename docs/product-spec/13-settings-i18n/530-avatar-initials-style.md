# 13.530 Avatar initials style (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Entry ids: TCD-001+.

This file details the TCD block: how initials show when there is no photo. Every entry follows the entry template.

### TCD-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Avatar initials style
- **What it does:** one letter, two letters or an icon.
- **Rules and edge cases:**
  1. Two letters is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; people.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TCD-002 Arabic names

- **Parent / sub-features:** Settings -> Appearance -> Avatar initials style
- **What it does:** Arabic initials follow letter rules.
- **Rules and edge cases:**
  1. Names are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; people.
- **Dependencies:** TCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic names behavior (unit tests).
  - [ ] Arabic names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Initials follow the name direction.

### TCD-003 Mixed scripts

- **Parent / sub-features:** Settings -> Appearance -> Avatar initials style
- **What it does:** Latin and Arabic names both work.
- **Rules and edge cases:**
  1. Direction isolation applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; people.
- **Dependencies:** TCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mixed scripts behavior (unit tests).
  - [ ] Mixed scripts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Initials follow the name direction.

### TCD-004 Screen readers

- **Parent / sub-features:** Settings -> Appearance -> Avatar initials style
- **What it does:** the full name is read, not the initials.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; people.
- **Dependencies:** TCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Initials follow the name direction.

### TCD-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Avatar initials style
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
- **Repo placement:** Settings -> Appearance; people.
- **Dependencies:** TCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
