# 13.369 Keep screen on while reading (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: GHL-001+.

This file details the GHL block: whether the screen stays on during reading. Every entry follows the entry template.

### GHL-001 Style choices

- **Parent / sub-features:** Settings -> Display -> Screen timeout
- **What it does:** the screen follows the system, stays on while reading or stays on while charging.
- **Rules and edge cases:**
  1. Follows the system is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Display; power.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### GHL-002 Battery

- **Parent / sub-features:** Settings -> Display -> Screen timeout
- **What it does:** the setting respects low battery.
- **Rules and edge cases:**
  1. Low battery returns to the system timeout, tested.
  2. A text note says so, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Display; power.
- **Dependencies:** GHL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Battery behavior (unit tests).
  - [ ] Battery display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GHL-003 Surfaces

- **Parent / sub-features:** Settings -> Display -> Screen timeout
- **What it does:** only reading and listening surfaces keep the screen on.
- **Rules and edge cases:**
  1. Settings screens do not, tested.
  2. The list is shown in text, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Display; power.
- **Dependencies:** GHL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Surfaces behavior (unit tests).
  - [ ] Surfaces display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### GHL-004 Release

- **Parent / sub-features:** Settings -> Display -> Screen timeout
- **What it does:** the screen can sleep again at once.
- **Rules and edge cases:**
  1. Leaving the surface releases it, tested.
  2. Pausing releases after a short wait, tested.
  3. Tests cover each, tested.
  4. No stuck state after a crash, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Display; power.
- **Dependencies:** GHL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Release behavior (unit tests).
  - [ ] Release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GHL-005 Reset

- **Parent / sub-features:** Settings -> Display -> Screen timeout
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
- **Repo placement:** Settings -> Display; power.
- **Dependencies:** GHL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
