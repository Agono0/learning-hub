# 13.328 Popover placement (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: MBQ-001+.

This file details the MBQ block: where small floating panels open. Every entry follows the entry template.

### MBQ-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Popovers
- **What it does:** popovers open above, below or where there is room.
- **Rules and edge cases:**
  1. Where there is room is the default, tested.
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

### MBQ-002 Direction

- **Parent / sub-features:** Settings -> Interface -> Popovers
- **What it does:** popovers align with the reading direction.
- **Rules and edge cases:**
  1. Alignment follows the reading start side, tested.
  2. Arrows mirror, tested.
  3. Tests cover each, tested.
  4. Screen edges are respected, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** MBQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alignment mirrors.

### MBQ-003 Dismissal

- **Parent / sub-features:** Settings -> Interface -> Popovers
- **What it does:** popovers close in clear ways.
- **Rules and edge cases:**
  1. Escape closes and returns focus, tested.
  2. Outside tap closes, tested.
  3. Tests cover each, tested.
  4. Focus stays inside while open, tested.
  5. A close button has a text name, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** MBQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dismissal behavior (unit tests).
  - [ ] Dismissal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Close button follows the reading direction.

### MBQ-004 Popover keyboard use

- **Parent / sub-features:** Settings -> Interface -> Popovers
- **What it does:** popovers work by keyboard.
- **Rules and edge cases:**
  1. Enter opens, tested.
  2. Tab moves inside, tested.
  3. Focus returns to the opener, tested.
  4. Screen readers hear the title, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** MBQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Popover keyboard use behavior (unit tests).
  - [ ] Popover keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### MBQ-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Popovers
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
- **Dependencies:** MBQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
