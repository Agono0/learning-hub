# 13.307 Radio group layout (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: LDP-001+.

This file details the LDP block: how choice groups are laid out. Every entry follows the entry template.

### LDP-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Radio groups
- **What it does:** groups lay out as a column, a row or a grid.
- **Rules and edge cases:**
  1. Column is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LDP-002 Group name

- **Parent / sub-features:** Settings -> Interface -> Radio groups
- **What it does:** each group has a spoken name.
- **Rules and edge cases:**
  1. The name is text, tested.
  2. The name localizes, tested.
  3. Required groups say so, tested.
  4. Tests cover each, tested.
  5. Errors name the group, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LDP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Group name behavior (unit tests).
  - [ ] Group name display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Name localizes.

### LDP-003 Radio keyboard use

- **Parent / sub-features:** Settings -> Interface -> Radio groups
- **What it does:** groups work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys move and select, tested.
  2. Tab enters and leaves the group, tested.
  3. Focus ring is visible, tested.
  4. Selected item is spoken, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LDP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Radio keyboard use behavior (unit tests).
  - [ ] Radio keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### LDP-004 Wrapping

- **Parent / sub-features:** Settings -> Interface -> Radio groups
- **What it does:** long labels wrap.
- **Rules and edge cases:**
  1. Labels never truncate, tested.
  2. Rows keep spacing, tested.
  3. Tests cover each, tested.
  4. Zoom keeps groups usable, tested.
  5. Text size is respected, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LDP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wrapping behavior (unit tests).
  - [ ] Wrapping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Wrapping follows the language.

### LDP-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Radio groups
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
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LDP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
