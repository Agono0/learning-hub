# 13.418 Rename in place behavior (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: RZG-001+.

This file details the RZG block: how renaming an item works. Every entry follows the entry template.

### RZG-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Renaming
- **What it does:** rename opens a field in place, a dialog or a full page.
- **Rules and edge cases:**
  1. In place is the default, tested.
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

### RZG-002 Selection

- **Parent / sub-features:** Settings -> Interface -> Renaming
- **What it does:** the old name is selected for typing.
- **Rules and edge cases:**
  1. Select all is the default, tested.
  2. Tests cover each, tested.
  3. Cancel restores the name, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** RZG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Selection behavior (unit tests).
  - [ ] Selection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RZG-003 Names

- **Parent / sub-features:** Settings -> Interface -> Renaming
- **What it does:** names are checked simply.
- **Rules and edge cases:**
  1. Empty names are refused with a plain message, tested.
  2. Length is limited and shown, tested.
  3. Tests cover each, tested.
  4. Arabic and Latin names are allowed, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** RZG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RZG-004 Direction

- **Parent / sub-features:** Settings -> Interface -> Renaming
- **What it does:** names keep their own direction.
- **Rules and edge cases:**
  1. Direction is set from the text, tested.
  2. Caret placement is stable, tested.
  3. Tests cover each, tested.
  4. Copy keeps the order, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** RZG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the text.

### RZG-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Renaming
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
- **Dependencies:** RZG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
