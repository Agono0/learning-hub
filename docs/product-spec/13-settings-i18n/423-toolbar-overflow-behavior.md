# 13.423 Toolbar overflow behavior (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: XGM-001+.

This file details the XGM block: what happens when a toolbar runs out of space. Every entry follows the entry template.

### XGM-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Toolbars
- **What it does:** extra tools go to a menu, scroll or wrap.
- **Rules and edge cases:**
  1. A menu is the default, tested.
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

### XGM-002 Menu

- **Parent / sub-features:** Settings -> Interface -> Toolbars
- **What it does:** the menu is a text list.
- **Rules and edge cases:**
  1. Order is kept, tested.
  2. Labels are text, tested.
  3. Tests cover each, tested.
  4. Keyboard use is complete, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** XGM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Menu behavior (unit tests).
  - [ ] Menu display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The menu opens on the reading end side.

### XGM-003 Priority

- **Parent / sub-features:** Settings -> Interface -> Toolbars
- **What it does:** the most used tools stay visible.
- **Rules and edge cases:**
  1. The list is the product default, tested.
  2. Learners can pin tools, tested.
  3. Tests cover each, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** XGM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Priority behavior (unit tests).
  - [ ] Priority display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### XGM-004 Zoom

- **Parent / sub-features:** Settings -> Interface -> Toolbars
- **What it does:** zoom never hides tools.
- **Rules and edge cases:**
  1. Everything stays reachable, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No clipping, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** XGM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Zoom behavior (unit tests).
  - [ ] Zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XGM-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Toolbars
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
- **Dependencies:** XGM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
