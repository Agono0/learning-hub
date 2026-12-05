# 13.545 Scrollbar position (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Entry ids: TJC-001+.

This file details the TJC block: which side the scrollbar sits on. Every entry follows the entry template.

### TJC-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Scrollbar position
- **What it does:** start side, end side or follow the layout.
- **Rules and edge cases:**
  1. Follow the layout is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TJC-002 Layout

- **Parent / sub-features:** Settings -> Accessibility -> Scrollbar position
- **What it does:** following the layout is tested in both directions.
- **Rules and edge cases:**
  1. Mirroring is checked, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** TJC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Layout behavior (unit tests).
  - [ ] Layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar follows the reading direction.

### TJC-003 Touch

- **Parent / sub-features:** Settings -> Accessibility -> Scrollbar position
- **What it does:** the bar never covers controls.
- **Rules and edge cases:**
  1. Controls keep room, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** TJC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Touch behavior (unit tests).
  - [ ] Touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar follows the reading direction.

### TJC-004 Visibility

- **Parent / sub-features:** Settings -> Accessibility -> Scrollbar position
- **What it does:** visibility stays a separate setting.
- **Rules and edge cases:**
  1. Visibility is not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** TJC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Visibility behavior (unit tests).
  - [ ] Visibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar follows the reading direction.

### TJC-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Scrollbar position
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
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** TJC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
