# 13.343 Safe area edge padding (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: FJQ-001+.

This file details the FJQ block: how much space is kept near screen edges. Every entry follows the entry template.

### FJQ-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Screen edges
- **What it does:** edges keep standard, extra or minimal space.
- **Rules and edge cases:**
  1. Standard is the default, tested.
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

### FJQ-002 Notches

- **Parent / sub-features:** Settings -> Interface -> Screen edges
- **What it does:** notches and cutouts are respected.
- **Rules and edge cases:**
  1. Content never sits under a cutout, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Landscape is respected, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** FJQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Notches behavior (unit tests).
  - [ ] Notches display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both sides follow the reading direction.

### FJQ-003 Edge swipes

- **Parent / sub-features:** Settings -> Interface -> Screen edges
- **What it does:** extra space reduces accidental edge swipes.
- **Rules and edge cases:**
  1. Extra is a choice, tested.
  2. Gestures keep working, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** FJQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Edge swipes behavior (unit tests).
  - [ ] Edge swipes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FJQ-004 Large screens

- **Parent / sub-features:** Settings -> Interface -> Screen edges
- **What it does:** tablets and desktops keep readable margins.
- **Rules and edge cases:**
  1. Margins grow with the window, tested.
  2. Text lines stay readable, tested.
  3. Tests cover each, tested.
  4. Zoom keeps it usable, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** FJQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Large screens behavior (unit tests).
  - [ ] Large screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FJQ-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Screen edges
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
- **Dependencies:** FJQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
