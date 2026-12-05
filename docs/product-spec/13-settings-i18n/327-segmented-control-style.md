# 13.327 Segmented control style (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: LVX-001+.

This file details the LVX block: how joined choice buttons look. Every entry follows the entry template.

### LVX-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Segmented controls
- **What it does:** joined buttons show as a bar, as separate buttons or as a list.
- **Rules and edge cases:**
  1. Bar is the default, tested.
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

### LVX-002 Selected cue

- **Parent / sub-features:** Settings -> Interface -> Segmented controls
- **What it does:** the selected segment is clear.
- **Rules and edge cases:**
  1. A mark shape shows state, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Contrast is kept, tested.
  5. Color is not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LVX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Selected cue behavior (unit tests).
  - [ ] Selected cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LVX-003 Segment keyboard use

- **Parent / sub-features:** Settings -> Interface -> Segmented controls
- **What it does:** segments work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys move and select, tested.
  2. Tab enters and leaves, tested.
  3. Focus ring is visible, tested.
  4. Tests cover each key, tested.
  5. Group has a spoken name, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LVX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Segment keyboard use behavior (unit tests).
  - [ ] Segment keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### LVX-004 Narrow screens

- **Parent / sub-features:** Settings -> Interface -> Segmented controls
- **What it does:** segments fall back to a list.
- **Rules and edge cases:**
  1. The fallback keeps every choice, tested.
  2. Order is kept, tested.
  3. Tests cover each, tested.
  4. Labels never truncate, tested.
  5. Zoom keeps it usable, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LVX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Narrow screens behavior (unit tests).
  - [ ] Narrow screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### LVX-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Segmented controls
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
- **Dependencies:** LVX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
