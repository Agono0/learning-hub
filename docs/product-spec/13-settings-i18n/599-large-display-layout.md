# 13.599 Large display layout (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Entry ids: LDW-001+.

This file details the LDW block: how screens lay out on a very large display. Every entry follows the entry template.

### LDW-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Large display layout
- **What it does:** scale up, add columns or center a narrow view.
- **Rules and edge cases:**
  1. Center a narrow view is the default, tested.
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

### LDW-002 Line length

- **Parent / sub-features:** Settings -> Appearance -> Large display layout
- **What it does:** lines stay within the line length setting.
- **Rules and edge cases:**
  1. Setting is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** LDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Line length behavior (unit tests).
  - [ ] Line length display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.

### LDW-003 Distance

- **Parent / sub-features:** Settings -> Appearance -> Large display layout
- **What it does:** text stays legible from afar.
- **Rules and edge cases:**
  1. Minimum size follows the text size floor, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** LDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Distance behavior (unit tests).
  - [ ] Distance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.

### LDW-004 Input

- **Parent / sub-features:** Settings -> Appearance -> Large display layout
- **What it does:** touch and remote input both work.
- **Rules and edge cases:**
  1. Focus order is stable, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** LDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Input behavior (unit tests).
  - [ ] Input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Columns fill from the reading start side.

### LDW-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Large display layout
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
- **Dependencies:** LDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
