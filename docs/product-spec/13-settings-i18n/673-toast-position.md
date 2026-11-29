# 13.673 Toast position (detailed entries)

Header: repo checked at commit f0c77b6. Template: `../00-entry-template.md`. Entry ids: LKG-001+.

This file details the LKG block: where short pop up messages appear. Every entry follows the entry template.

### LKG-001 Style choices

- **Parent / sub-features:** Settings -> Notifications -> Toast position
- **What it does:** top, bottom or near the action.
- **Rules and edge cases:**
  1. Bottom is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Notifications; feedback.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LKG-002 Cover

- **Parent / sub-features:** Settings -> Notifications -> Toast position
- **What it does:** toasts do not cover the main control.
- **Rules and edge cases:**
  1. Layouts are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; feedback.
- **Dependencies:** LKG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Cover behavior (unit tests).
  - [ ] Cover display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position follows the reading direction.

### LKG-003 Time

- **Parent / sub-features:** Settings -> Notifications -> Toast position
- **What it does:** toasts stay long enough to read.
- **Rules and edge cases:**
  1. Duration follows the toast duration setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; feedback.
- **Dependencies:** LKG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Time behavior (unit tests).
  - [ ] Time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position follows the reading direction.

### LKG-004 Screen readers

- **Parent / sub-features:** Settings -> Notifications -> Toast position
- **What it does:** toasts are announced politely.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; feedback.
- **Dependencies:** LKG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position follows the reading direction.

### LKG-005 Reset

- **Parent / sub-features:** Settings -> Notifications -> Toast position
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
- **Repo placement:** Settings -> Notifications; feedback.
- **Dependencies:** LKG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
