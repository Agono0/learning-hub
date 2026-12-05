# 13.565 Mute duration default (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Entry ids: HXQ-001+.

This file details the HXQ block: how long a mute lasts by default. Every entry follows the entry template.

### HXQ-001 Style choices

- **Parent / sub-features:** Settings -> Notifications -> Mute duration default
- **What it does:** one hour, one day, one week or until turned off.
- **Rules and edge cases:**
  1. One day is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Notifications; muting.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### HXQ-002 Visibility

- **Parent / sub-features:** Settings -> Notifications -> Mute duration default
- **What it does:** muted state is always visible.
- **Rules and edge cases:**
  1. The muted state display applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; muting.
- **Dependencies:** HXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Visibility behavior (unit tests).
  - [ ] Visibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HXQ-003 Ending

- **Parent / sub-features:** Settings -> Notifications -> Mute duration default
- **What it does:** muting ends with a plain notice.
- **Rules and edge cases:**
  1. The notice can be turned off, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; muting.
- **Dependencies:** HXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Ending behavior (unit tests).
  - [ ] Ending display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HXQ-004 Time zones

- **Parent / sub-features:** Settings -> Notifications -> Mute duration default
- **What it does:** durations follow local time.
- **Rules and edge cases:**
  1. Zone changes are handled, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; muting.
- **Dependencies:** HXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Time zones behavior (unit tests).
  - [ ] Time zones display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HXQ-005 Reset

- **Parent / sub-features:** Settings -> Notifications -> Mute duration default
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
- **Repo placement:** Settings -> Notifications; muting.
- **Dependencies:** HXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
