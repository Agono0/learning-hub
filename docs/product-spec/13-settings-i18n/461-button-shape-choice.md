# 13.461 Button shape choice (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: YVQ-001+.

This file details the YVQ block: how buttons are shaped. Every entry follows the entry template.

### YVQ-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Button shape choice
- **What it does:** buttons are square, rounded or pill shaped.
- **Rules and edge cases:**
  1. Rounded is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; buttons.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### YVQ-002 Clarity

- **Parent / sub-features:** Settings -> Appearance -> Button shape choice
- **What it does:** shape never hides the label.
- **Rules and edge cases:**
  1. Labels fit in every shape, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; buttons.
- **Dependencies:** YVQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon placement follows the reading direction.

### YVQ-003 Focus

- **Parent / sub-features:** Settings -> Appearance -> Button shape choice
- **What it does:** the focus ring follows the shape.
- **Rules and edge cases:**
  1. The ring is never cut off, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; buttons.
- **Dependencies:** YVQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Focus behavior (unit tests).
  - [ ] Focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon placement follows the reading direction.

### YVQ-004 Consistency

- **Parent / sub-features:** Settings -> Appearance -> Button shape choice
- **What it does:** all primary buttons share one shape.
- **Rules and edge cases:**
  1. Icon buttons follow the same rule, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; buttons.
- **Dependencies:** YVQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon placement follows the reading direction.

### YVQ-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Button shape choice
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
- **Repo placement:** Settings -> Appearance; buttons.
- **Dependencies:** YVQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
