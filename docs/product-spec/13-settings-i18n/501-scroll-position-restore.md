# 13.501 Scroll position restore (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: DLM-001+.

This file details the DLM block: whether a page returns to where you left it. Every entry follows the entry template.

### DLM-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Scroll position restore
- **What it does:** position is restored always, for long pages only or never.
- **Rules and edge cases:**
  1. Long pages only is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DLM-002 Back navigation

- **Parent / sub-features:** Settings -> Reading -> Scroll position restore
- **What it does:** going back returns to the same spot.
- **Rules and edge cases:**
  1. The rule is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** DLM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Back navigation behavior (unit tests).
  - [ ] Back navigation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DLM-003 Changed content

- **Parent / sub-features:** Settings -> Reading -> Scroll position restore
- **What it does:** changed pages fall back to the top.
- **Rules and edge cases:**
  1. No jump to a wrong spot, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** DLM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Changed content behavior (unit tests).
  - [ ] Changed content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DLM-004 Privacy

- **Parent / sub-features:** Settings -> Reading -> Scroll position restore
- **What it does:** positions stay on the device.
- **Rules and edge cases:**
  1. Clearing data resets them, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** DLM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DLM-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Scroll position restore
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
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** DLM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
