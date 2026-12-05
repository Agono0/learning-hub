# 13.818 Date field calendar icon (detailed entries)

Header: repo checked at commit 6442db9. Template: `../00-entry-template.md`. Entry ids: DLH-001+.

This file details the DLH block: whether date fields show a picker icon. Every entry follows the entry template.

### DLH-001 Style choices

- **Parent / sub-features:** Settings -> Forms -> Date field calendar icon
- **What it does:** hidden, shown or shown on focus.
- **Rules and edge cases:**
  1. Shown is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DLH-002 Typing

- **Parent / sub-features:** Settings -> Forms -> Date field calendar icon
- **What it does:** typing a date always works.
- **Rules and edge cases:**
  1. The icon is not the only way, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** DLH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Typing behavior (unit tests).
  - [ ] Typing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the reading end side.

### DLH-003 Screen readers

- **Parent / sub-features:** Settings -> Forms -> Date field calendar icon
- **What it does:** the control is named and its state read.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** DLH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the reading end side.

### DLH-004 Scope

- **Parent / sub-features:** Settings -> Forms -> Date field calendar icon
- **What it does:** the setting is separate from the form density.
- **Rules and edge cases:**
  1. The scope is stated in text, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** DLH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the reading end side.

### DLH-005 Reset

- **Parent / sub-features:** Settings -> Forms -> Date field calendar icon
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
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** DLH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
