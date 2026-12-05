# 13.341 Full screen behavior (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: CGM-001+.

This file details the CGM block: how full-screen views start and end. Every entry follows the entry template.

### CGM-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Full screen
- **What it does:** full screen is manual, automatic for reading or off.
- **Rules and edge cases:**
  1. Manual is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CGM-002 Keyboard use

- **Parent / sub-features:** Settings -> Interface -> Full screen
- **What it does:** this works by keyboard.
- **Rules and edge cases:**
  1. Enter or Space acts, tested.
  2. Focus ring is visible, tested.
  3. Screen readers hear the label and state, tested.
  4. Tests cover each key, tested.
  5. Escape always exits, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** CGM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard use behavior (unit tests).
  - [ ] Keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### CGM-003 Exit cue

- **Parent / sub-features:** Settings -> Interface -> Full screen
- **What it does:** the way out is always shown.
- **Rules and edge cases:**
  1. An exit button has a text name, tested.
  2. Gesture hints show once, tested.
  3. Tests cover each, tested.
  4. Escape works, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** CGM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Exit cue behavior (unit tests).
  - [ ] Exit cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### CGM-004 System bars

- **Parent / sub-features:** Settings -> Interface -> Full screen
- **What it does:** system bars hide and show by choice.
- **Rules and edge cases:**
  1. Bars show on a edge swipe, tested.
  2. Time and battery can stay visible, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** CGM-001, the Settings interface options.
- **Acceptance:**
  - [ ] System bars behavior (unit tests).
  - [ ] System bars display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CGM-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Full screen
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
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** CGM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
