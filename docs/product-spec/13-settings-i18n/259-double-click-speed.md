# 13.259 Double click speed (detailed entries)

Header: repo checked at commit f28dc85. Template: `../00-entry-template.md`. Entry ids: JXN-001+.

This file details the JXN block: how much time and movement a double click allows. Every entry follows the entry template.

### JXN-001 Speed choices

- **Parent / sub-features:** Settings -> Accessibility -> Click timing
- **What it does:** double click timing is fast, standard or slow.
- **Rules and edge cases:**
  1. Standard follows the system value, tested.
  2. Slow doubles the allowed gap, a proposal [unverified], tested.
  3. The choice persists per device, tested.
  4. A test area shows the result, tested.
  5. No action needs a double click only, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with test area.
- **Repo placement:** Settings -> Accessibility; pointer devices.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Speed choices behavior (unit tests).
  - [ ] Speed choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JXN-002 Movement tolerance

- **Parent / sub-features:** Settings -> Accessibility -> Click timing
- **What it does:** small pointer movement still counts as one click.
- **Rules and edge cases:**
  1. Tolerance is small, standard or large, tested.
  2. Large helps hand tremor, tested.
  3. The choice persists per device, tested.
  4. The test area shows it, tested.
  5. Tests cover each, tested.
- **Data:** Per-device tolerance.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Accessibility; pointer devices.
- **Dependencies:** JXN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Movement tolerance behavior (unit tests).
  - [ ] Movement tolerance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JXN-003 Single-click alternatives

- **Parent / sub-features:** Settings -> Accessibility -> Click timing
- **What it does:** every double-click action has another path.
- **Rules and edge cases:**
  1. A menu item or key does the same, tested.
  2. The alternative is listed in help, tested.
  3. Tests list each action, tested.
  4. Missing alternatives are bugs, stated, tested.
  5. Touch has a tap path, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Accessibility; pointer devices.
- **Dependencies:** JXN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Single-click alternatives behavior (unit tests).
  - [ ] Single-click alternatives display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### JXN-004 Drag threshold

- **Parent / sub-features:** Settings -> Accessibility -> Click timing
- **What it does:** how far a press moves before a drag starts.
- **Rules and edge cases:**
  1. Choices are small, standard and large, tested.
  2. Large avoids accidental drags, tested.
  3. Every drag has a button alternative, tested.
  4. The choice persists per device, tested.
  5. Tests cover thresholds, tested.
- **Data:** Per-device threshold.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Accessibility; pointer devices.
- **Dependencies:** JXN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Drag threshold behavior (unit tests).
  - [ ] Drag threshold display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JXN-005 Click timing reset

- **Parent / sub-features:** Settings -> Accessibility -> Click timing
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
- **Repo placement:** Settings -> Accessibility; pointer devices.
- **Dependencies:** JXN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Click timing reset behavior (unit tests).
  - [ ] Click timing reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
