# 13.422 Grid reading order (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: WFL-001+.

This file details the WFL block: the order cards and tiles are read and tabbed. Every entry follows the entry template.

### WFL-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Grids
- **What it does:** order follows rows, columns or the visual order.
- **Rules and edge cases:**
  1. Rows is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### WFL-002 Match

- **Parent / sub-features:** Settings -> Accessibility -> Grids
- **What it does:** tab order matches the visual order.
- **Rules and edge cases:**
  1. Right-to-left grids start on the right, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No jumps, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; layout.
- **Dependencies:** WFL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Match behavior (unit tests).
  - [ ] Match display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Grids mirror.

### WFL-003 Size changes

- **Parent / sub-features:** Settings -> Accessibility -> Grids
- **What it does:** reflow keeps the order.
- **Rules and edge cases:**
  1. Zoom keeps the order, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Focus is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; layout.
- **Dependencies:** WFL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Size changes behavior (unit tests).
  - [ ] Size changes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WFL-004 Names

- **Parent / sub-features:** Settings -> Accessibility -> Grids
- **What it does:** each tile has a spoken name.
- **Rules and edge cases:**
  1. Names are text, tested.
  2. Position is available on request, tested.
  3. Tests cover each, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; layout.
- **Dependencies:** WFL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WFL-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Grids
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
- **Repo placement:** Settings -> Accessibility; layout.
- **Dependencies:** WFL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
