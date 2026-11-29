# 13.677 Form label position (detailed entries)

Header: repo checked at commit f0c77b6. Template: `../00-entry-template.md`. Entry ids: UDL-001+.

This file details the UDL block: where labels sit relative to fields. Every entry follows the entry template.

### UDL-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Form label position
- **What it does:** above or beside.
- **Rules and edge cases:**
  1. Above is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### UDL-002 Narrow screens

- **Parent / sub-features:** Settings -> Reading -> Form label position
- **What it does:** labels move above when space is short.
- **Rules and edge cases:**
  1. Layouts are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; forms.
- **Dependencies:** UDL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Narrow screens behavior (unit tests).
  - [ ] Narrow screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Beside means on the reading start side.

### UDL-003 Zoom

- **Parent / sub-features:** Settings -> Reading -> Form label position
- **What it does:** zoom keeps labels with fields.
- **Rules and edge cases:**
  1. No overlap, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; forms.
- **Dependencies:** UDL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Zoom behavior (unit tests).
  - [ ] Zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Beside means on the reading start side.

### UDL-004 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Form label position
- **What it does:** labels are linked to fields.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; forms.
- **Dependencies:** UDL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Beside means on the reading start side.

### UDL-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Form label position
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
- **Repo placement:** Settings -> Reading; forms.
- **Dependencies:** UDL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
