# 13.347 Bulk action bar position (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: KNV-001+.

This file details the KNV block: where actions for selected rows appear. Every entry follows the entry template.

### KNV-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Bulk actions
- **What it does:** the bar sits at the top, at the bottom or floats.
- **Rules and edge cases:**
  1. Bottom is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KNV-002 Bar content

- **Parent / sub-features:** Settings -> Interface -> Bulk actions
- **What it does:** the bar shows only actions that fit the selection.
- **Rules and edge cases:**
  1. Unavailable actions are hidden or explained, tested.
  2. Labels are text, tested.
  3. Tests cover each, tested.
  4. The count shows, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** KNV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Bar content behavior (unit tests).
  - [ ] Bar content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels localize.

### KNV-003 Destructive actions

- **Parent / sub-features:** Settings -> Interface -> Bulk actions
- **What it does:** destructive actions ask first.
- **Rules and edge cases:**
  1. Confirmation follows the confirmation setting, tested.
  2. Undo is offered, tested.
  3. Tests cover each, tested.
  4. The action names the count, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** KNV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Destructive actions behavior (unit tests).
  - [ ] Destructive actions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### KNV-004 Keyboard use

- **Parent / sub-features:** Settings -> Interface -> Bulk actions
- **What it does:** this works by keyboard.
- **Rules and edge cases:**
  1. Enter or Space acts, tested.
  2. Focus ring is visible, tested.
  3. Screen readers hear the label and state, tested.
  4. Tests cover each key, tested.
  5. Escape clears the selection, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** KNV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard use behavior (unit tests).
  - [ ] Keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### KNV-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Bulk actions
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
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** KNV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
