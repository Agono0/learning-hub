# 13.592 Gesture hint display (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Entry ids: CVN-001+.

This file details the CVN block: whether gestures show a short hint. Every entry follows the entry template.

### CVN-001 Style choices

- **Parent / sub-features:** Settings -> Help -> Gesture hint display
- **What it does:** hints show until used, always or never.
- **Rules and edge cases:**
  1. Until used is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Help; hints.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CVN-002 Alternatives

- **Parent / sub-features:** Settings -> Help -> Gesture hint display
- **What it does:** every gesture has a plain route.
- **Rules and edge cases:**
  1. Menu route exists, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; hints.
- **Dependencies:** CVN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Alternatives behavior (unit tests).
  - [ ] Alternatives display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint arrows follow the reading direction.

### CVN-003 Quiet

- **Parent / sub-features:** Settings -> Help -> Gesture hint display
- **What it does:** hints never block content.
- **Rules and edge cases:**
  1. Hints are dismissible, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; hints.
- **Dependencies:** CVN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Quiet behavior (unit tests).
  - [ ] Quiet display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint arrows follow the reading direction.

### CVN-004 Memory

- **Parent / sub-features:** Settings -> Help -> Gesture hint display
- **What it does:** used gestures are remembered per device.
- **Rules and edge cases:**
  1. Reset restores the hints, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; hints.
- **Dependencies:** CVN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint arrows follow the reading direction.

### CVN-005 Reset

- **Parent / sub-features:** Settings -> Help -> Gesture hint display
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
- **Repo placement:** Settings -> Help; hints.
- **Dependencies:** CVN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
