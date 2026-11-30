# 13.587 Two pane breakpoint (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Entry ids: PGY-001+.

This file details the PGY block: at what width two panes appear. Every entry follows the entry template.

### PGY-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Two pane breakpoint
- **What it does:** narrow, standard or wide breakpoint.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PGY-002 Switching

- **Parent / sub-features:** Settings -> Appearance -> Two pane breakpoint
- **What it does:** changes never lose the page.
- **Rules and edge cases:**
  1. Selection is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** PGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Switching behavior (unit tests).
  - [ ] Switching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List pane sits on the start side.

### PGY-003 Zoom

- **Parent / sub-features:** Settings -> Appearance -> Two pane breakpoint
- **What it does:** large text can switch to one pane.
- **Rules and edge cases:**
  1. No clipped content, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** PGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Zoom behavior (unit tests).
  - [ ] Zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List pane sits on the start side.

### PGY-004 Split view

- **Parent / sub-features:** Settings -> Appearance -> Two pane breakpoint
- **What it does:** the split view settings stay separate.
- **Rules and edge cases:**
  1. Settings are not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** PGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Split view behavior (unit tests).
  - [ ] Split view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List pane sits on the start side.

### PGY-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Two pane breakpoint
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
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** PGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
