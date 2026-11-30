# 13.597 Fullscreen reading behavior (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Entry ids: JBT-001+.

This file details the JBT block: how full screen reading looks. Every entry follows the entry template.

### JBT-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Fullscreen reading behavior
- **What it does:** hide all chrome, keep a thin bar or keep the toolbar.
- **Rules and edge cases:**
  1. Keep a thin bar is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JBT-002 Exit

- **Parent / sub-features:** Settings -> Reading -> Fullscreen reading behavior
- **What it does:** exit is always one action.
- **Rules and edge cases:**
  1. A key and a button both work, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading.
- **Dependencies:** JBT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Exit behavior (unit tests).
  - [ ] Exit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JBT-003 Clock

- **Parent / sub-features:** Settings -> Reading -> Fullscreen reading behavior
- **What it does:** system time is not hidden by the app.
- **Rules and edge cases:**
  1. The device status stays reachable, tested.
  2. The note is plain text [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading.
- **Dependencies:** JBT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clock behavior (unit tests).
  - [ ] Clock display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JBT-004 Focus

- **Parent / sub-features:** Settings -> Reading -> Fullscreen reading behavior
- **What it does:** focus is never lost on entering.
- **Rules and edge cases:**
  1. Focus moves to the text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading.
- **Dependencies:** JBT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Focus behavior (unit tests).
  - [ ] Focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JBT-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Fullscreen reading behavior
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
- **Repo placement:** Settings -> Reading; reading.
- **Dependencies:** JBT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
