# 13.779 History entry date form (detailed entries)

Header: repo checked at commit 83b34a1. Template: `../00-entry-template.md`. Entry ids: QNK-001+.

This file details the QNK block: how dates show on history entries. Every entry follows the entry template.

### QNK-001 Style choices

- **Parent / sub-features:** Settings -> Home -> History entry date form
- **What it does:** relative, exact or both.
- **Rules and edge cases:**
  1. Both is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Home; history.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QNK-002 Calendars

- **Parent / sub-features:** Settings -> Home -> History entry date form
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
- **Repo placement:** Settings -> Home; history.
- **Dependencies:** QNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Calendars behavior (unit tests).
  - [ ] Calendars display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their own direction.

### QNK-003 Screen readers

- **Parent / sub-features:** Settings -> Home -> History entry date form
- **What it does:** the choice is read as intended.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Home; history.
- **Dependencies:** QNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their own direction.

### QNK-004 Scope

- **Parent / sub-features:** Settings -> Home -> History entry date form
- **What it does:** the setting is separate from the layout presets.
- **Rules and edge cases:**
  1. The scope is stated in text, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Home; history.
- **Dependencies:** QNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their own direction.

### QNK-005 Reset

- **Parent / sub-features:** Settings -> Home -> History entry date form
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
- **Repo placement:** Settings -> Home; history.
- **Dependencies:** QNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
