# 13.260 Long press duration (detailed entries)

Header: repo checked at commit f28dc85. Template: `../00-entry-template.md`. Entry ids: KZD-001+.

This file details the KZD block: how long a press must last to count as a long press. Every entry follows the entry template.

### KZD-001 Duration choices

- **Parent / sub-features:** Settings -> Accessibility -> Touch timing
- **What it does:** long press is short, standard or long.
- **Rules and edge cases:**
  1. Standard follows the system value, tested.
  2. Long adds a half second, a proposal [unverified], tested.
  3. The choice persists per device, tested.
  4. A test area shows the result, tested.
  5. No action needs a long press only, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with test area.
- **Repo placement:** Settings -> Accessibility; touch devices.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Duration choices behavior (unit tests).
  - [ ] Duration choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KZD-002 Long press feedback

- **Parent / sub-features:** Settings -> Accessibility -> Touch timing
- **What it does:** a press shows progress before it triggers.
- **Rules and edge cases:**
  1. A ring fills during the press, tested.
  2. Reduced motion shows a static state, tested.
  3. Lifting early cancels, tested.
  4. Haptics follow the system setting, tested.
  5. Tests cover cancel, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch devices.
- **Dependencies:** KZD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Long press feedback behavior (unit tests).
  - [ ] Long press feedback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KZD-003 Long press alternatives

- **Parent / sub-features:** Settings -> Accessibility -> Touch timing
- **What it does:** every long-press action has another path.
- **Rules and edge cases:**
  1. A menu item or button does the same, tested.
  2. The alternative is listed in help, tested.
  3. Tests list each action, tested.
  4. Missing alternatives are bugs, stated, tested.
  5. Keyboard has a shortcut, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Accessibility; touch devices.
- **Dependencies:** KZD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Long press alternatives behavior (unit tests).
  - [ ] Long press alternatives display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### KZD-004 Touch hold and drag

- **Parent / sub-features:** Settings -> Accessibility -> Touch timing
- **What it does:** hold-then-drag uses the same duration.
- **Rules and edge cases:**
  1. The duration applies to drag starts, tested.
  2. Every drag has a button alternative, tested.
  3. Cancel returns the item, tested.
  4. Tests cover each path, tested.
  5. Screen readers get the move buttons, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch devices.
- **Dependencies:** KZD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Touch hold and drag behavior (unit tests).
  - [ ] Touch hold and drag display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KZD-005 Touch timing reset

- **Parent / sub-features:** Settings -> Accessibility -> Touch timing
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
- **Repo placement:** Settings -> Accessibility; touch devices.
- **Dependencies:** KZD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Touch timing reset behavior (unit tests).
  - [ ] Touch timing reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
