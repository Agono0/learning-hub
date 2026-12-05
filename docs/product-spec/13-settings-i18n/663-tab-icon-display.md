# 13.663 Tab icon display (detailed entries)

Header: repo checked at commit 29b67fa. Template: `../00-entry-template.md`. Entry ids: RMG-001+.

This file details the RMG block: whether tabs show small icons. Every entry follows the entry template.

### RMG-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Tab icon display
- **What it does:** icons, text or both.
- **Rules and edge cases:**
  1. Both is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RMG-002 Not icon alone

- **Parent / sub-features:** Settings -> Appearance -> Tab icon display
- **What it does:** tabs always have text.
- **Rules and edge cases:**
  1. Names are shortened safely, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** RMG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not icon alone behavior (unit tests).
  - [ ] Not icon alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.

### RMG-003 Consistency

- **Parent / sub-features:** Settings -> Appearance -> Tab icon display
- **What it does:** icons follow the icon style setting.
- **Rules and edge cases:**
  1. Style is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** RMG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.

### RMG-004 Screen readers

- **Parent / sub-features:** Settings -> Appearance -> Tab icon display
- **What it does:** the tab name is read with its state.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** RMG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the start side.

### RMG-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Tab icon display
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
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** RMG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
