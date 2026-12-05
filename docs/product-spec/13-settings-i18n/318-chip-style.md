# 13.318 Chip style (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: YTF-001+.

This file details the YTF block: how small tag and filter chips look. Every entry follows the entry template.

### YTF-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Chips
- **What it does:** chips are filled, outlined or plain text.
- **Rules and edge cases:**
  1. Outlined is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; filters and tags.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### YTF-002 Remove action

- **Parent / sub-features:** Settings -> Interface -> Chips
- **What it does:** chips with a remove action have a text name.
- **Rules and edge cases:**
  1. The name says what is removed, tested.
  2. Targets meet the touch minimum, tested.
  3. Tests cover each, tested.
  4. Delete key removes when focused, tested.
  5. Undo is offered, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; filters and tags.
- **Dependencies:** YTF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Remove action behavior (unit tests).
  - [ ] Remove action display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Remove sits on the reading end side.

### YTF-003 Selected cue

- **Parent / sub-features:** Settings -> Interface -> Chips
- **What it does:** selected chips are clear.
- **Rules and edge cases:**
  1. A mark shape shows state, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Contrast is kept, tested.
  5. Color is not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; filters and tags.
- **Dependencies:** YTF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Selected cue behavior (unit tests).
  - [ ] Selected cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YTF-004 Wrapping

- **Parent / sub-features:** Settings -> Interface -> Chips
- **What it does:** chips wrap to new lines.
- **Rules and edge cases:**
  1. No chip is cut, tested.
  2. Order follows the reading direction, tested.
  3. Tests cover each, tested.
  4. Zoom keeps chips usable, tested.
  5. Long text truncates with a full-name tip, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; filters and tags.
- **Dependencies:** YTF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wrapping behavior (unit tests).
  - [ ] Wrapping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order mirrors.

### YTF-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Chips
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
- **Repo placement:** Settings -> Interface; filters and tags.
- **Dependencies:** YTF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
